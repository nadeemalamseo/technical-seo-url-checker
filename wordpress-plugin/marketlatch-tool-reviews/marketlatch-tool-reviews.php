<?php
/**
 * Plugin Name: MarketLatch Tool Reviews
 * Description: Moderated reviews and developer feedback for MarketLatch static tools.
 * Version: 1.1.2
 * Author: MarketLatch
 * License: GPL-2.0-or-later
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final class MarketLatch_Tool_Reviews {
	const VERSION      = '1.1.2';
	const MAX_BODY_BYTES = 10000;
	const SUMMARY_CACHE_TTL = 300;
	const POST_TYPE    = 'ml_tool_review';
	const REST_NS      = 'marketlatch/v1';
	const TOOL_SLUG    = 'technical-seo-url-checker';
	const TOOL_URL     = 'https://marketlatch.com/free-seo-tools/technical-seo-url-checker/';
	const TOOL_NAME    = 'MarketLatch Technical SEO URL Checker';
	const CONSENT_VERSION = '2026-11-29-v1';
	const CONSENT_TEXT = 'I confirm this feedback reflects my own experience or testing, and I allow MarketLatch to publish it with the display name above after moderation.';
	const MAX_REVIEWS  = 40;
	const RATE_LIMIT   = 5;
	const RATE_LIMIT_LOCK_STALE_AFTER = 30;

	public static function init() {
		register_activation_hook( __FILE__, array( __CLASS__, 'activate' ) );
		add_action( 'init', array( __CLASS__, 'register_post_type' ), 0 );
		add_action( 'admin_init', array( __CLASS__, 'maybe_upgrade_capabilities' ) );
		add_action( 'transition_post_status', array( __CLASS__, 'invalidate_summary_cache_on_status_change' ), 10, 3 );
		add_action( 'deleted_post', array( __CLASS__, 'invalidate_summary_cache_on_delete' ), 10, 2 );
		add_action( 'added_post_meta', array( __CLASS__, 'invalidate_summary_cache_on_meta_change' ), 10, 3 );
		add_action( 'updated_post_meta', array( __CLASS__, 'invalidate_summary_cache_on_meta_change' ), 10, 3 );
		add_action( 'deleted_post_meta', array( __CLASS__, 'invalidate_summary_cache_on_meta_change' ), 10, 3 );
		add_action( 'rest_api_init', array( __CLASS__, 'register_routes' ) );
		add_filter( 'manage_' . self::POST_TYPE . '_posts_columns', array( __CLASS__, 'admin_columns' ) );
		add_action( 'manage_' . self::POST_TYPE . '_posts_custom_column', array( __CLASS__, 'render_admin_column' ), 10, 2 );
		add_action( 'add_meta_boxes_' . self::POST_TYPE, array( __CLASS__, 'add_admin_meta_box' ) );
	}

	public static function activate() {
		self::grant_moderation_capabilities();
		update_option( 'mltr_capabilities_version', self::VERSION, false );
	}

	public static function maybe_upgrade_capabilities() {
		if ( self::VERSION !== get_option( 'mltr_capabilities_version' ) ) {
			self::grant_moderation_capabilities();
			update_option( 'mltr_capabilities_version', self::VERSION, false );
		}
	}

	private static function grant_moderation_capabilities() {
		$administrator = get_role( 'administrator' );
		if ( ! $administrator ) {
			return;
		}
		$capabilities = array(
			'edit_mltr_review', 'read_mltr_review', 'delete_mltr_review',
			'edit_mltr_reviews', 'edit_others_mltr_reviews', 'publish_mltr_reviews',
			'read_private_mltr_reviews', 'delete_mltr_reviews', 'delete_private_mltr_reviews',
			'delete_published_mltr_reviews', 'delete_others_mltr_reviews',
			'edit_private_mltr_reviews', 'edit_published_mltr_reviews',
		);
		foreach ( $capabilities as $capability ) {
			$administrator->add_cap( $capability );
		}
	}

	public static function register_post_type() {
		$labels = array(
			'name'               => 'Tool Reviews',
			'singular_name'      => 'Tool Review',
			'menu_name'          => 'Tool Reviews',
			'add_new_item'       => 'Add Tool Review',
			'edit_item'          => 'Review / Feedback',
			'new_item'           => 'New Tool Review',
			'view_item'          => 'View Tool Review',
			'search_items'       => 'Search Tool Reviews',
			'not_found'          => 'No tool reviews found',
			'not_found_in_trash' => 'No tool reviews found in Trash',
		);

		register_post_type(
			self::POST_TYPE,
			array(
				'labels'              => $labels,
				'public'              => false,
				'publicly_queryable'  => false,
				'exclude_from_search' => true,
				'show_ui'             => true,
				'show_in_menu'        => true,
				'show_in_rest'        => false,
				'has_archive'         => false,
				'rewrite'             => false,
				'menu_icon'           => 'dashicons-star-filled',
				'supports'            => array( 'title', 'editor' ),
				'capability_type'     => array( 'mltr_review', 'mltr_reviews' ),
				'map_meta_cap'        => true,
			)
		);
	}

	public static function register_routes() {
		register_rest_route(
			self::REST_NS,
			'/tool-reviews/' . self::TOOL_SLUG,
			array(
				array(
					'methods'             => WP_REST_Server::READABLE,
					'callback'            => array( __CLASS__, 'get_reviews' ),
					'permission_callback' => '__return_true',
				),
				array(
					'methods'             => WP_REST_Server::CREATABLE,
					'callback'            => array( __CLASS__, 'submit_review' ),
					'permission_callback' => '__return_true',
				),
			)
		);
	}

	private static function response( $data, $status = 200 ) {
		$response = new WP_REST_Response( $data, $status );
		$response->header( 'Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0' );
		$response->header( 'X-Content-Type-Options', 'nosniff' );
		return $response;
	}

	private static function rating_summary_cache_key() {
		return 'mltr_rating_summary_' . self::TOOL_SLUG;
	}

	private static function get_rating_summary() {
		$cached = get_transient( self::rating_summary_cache_key() );
		if ( is_array( $cached ) && isset( $cached['count'] ) && array_key_exists( 'average', $cached ) ) {
			return $cached;
		}
		global $wpdb;
		$sql = $wpdb->prepare(
			"SELECT COUNT(*) AS rating_count, AVG(review_rating) AS rating_average FROM (
				SELECT p.ID, MAX(CAST(rating.meta_value AS UNSIGNED)) AS review_rating
				FROM {$wpdb->posts} AS p
				INNER JOIN {$wpdb->postmeta} AS tool_meta ON tool_meta.post_id = p.ID AND tool_meta.meta_key = %s AND tool_meta.meta_value = %s
				INNER JOIN {$wpdb->postmeta} AS type_meta ON type_meta.post_id = p.ID AND type_meta.meta_key = %s AND type_meta.meta_value = %s
				INNER JOIN {$wpdb->postmeta} AS rating ON rating.post_id = p.ID AND rating.meta_key = %s AND rating.meta_value IN ('1','2','3','4','5')
				WHERE p.post_type = %s AND p.post_status = %s
				GROUP BY p.ID
			) AS approved_ratings",
			'_mltr_tool', self::TOOL_SLUG, '_mltr_reviewer_type', 'tool_user', '_mltr_rating', self::POST_TYPE, 'publish'
		);
		$row = $wpdb->get_row( $sql, ARRAY_A );
		$count = $row ? (int) $row['rating_count'] : 0;
		$summary = array(
			'count'   => $count,
			'average' => $count && null !== $row['rating_average'] ? round( (float) $row['rating_average'], 1 ) : null,
		);
		set_transient( self::rating_summary_cache_key(), $summary, self::SUMMARY_CACHE_TTL );
		return $summary;
	}

	public static function invalidate_summary_cache_on_status_change( $new_status, $old_status, $post ) {
		if ( $post instanceof WP_Post && self::POST_TYPE === $post->post_type ) {
			delete_transient( self::rating_summary_cache_key() );
		}
	}

	public static function invalidate_summary_cache_on_delete( $post_id, $post ) {
		if ( $post instanceof WP_Post && self::POST_TYPE === $post->post_type ) {
			delete_transient( self::rating_summary_cache_key() );
		}
	}

	public static function invalidate_summary_cache_on_meta_change( $meta_id, $post_id, $meta_key ) {
		if ( in_array( $meta_key, array( '_mltr_tool', '_mltr_reviewer_type', '_mltr_rating' ), true ) && self::POST_TYPE === get_post_type( $post_id ) ) {
			delete_transient( self::rating_summary_cache_key() );
		}
	}


    private static function get_review_ratings( $posts ) {
        if ( empty( $posts ) ) {
            return array();
        }

        $post_ids = array_values( array_unique( array_filter( array_map( 'absint', wp_list_pluck( $posts, 'ID' ) ) ) ) );
        if ( empty( $post_ids ) ) {
            return array();
        }

        global $wpdb;
        $ids_sql = implode( ',', $post_ids );
        $sql = $wpdb->prepare(
            "SELECT post_id, MAX(CAST(meta_value AS UNSIGNED)) AS rating
            FROM {$wpdb->postmeta}
            WHERE meta_key = %s AND meta_value IN ('1','2','3','4','5') AND post_id IN ({$ids_sql})
            GROUP BY post_id",
            '_mltr_rating'
        );
        $rows = $wpdb->get_results( $sql, ARRAY_A );
        $ratings = array();
        foreach ( $rows as $row ) {
            $ratings[ (int) $row['post_id'] ] = (int) $row['rating'];
        }
        return $ratings;
    }

	public static function get_reviews() {
		$summary = self::get_rating_summary();
		$user_posts = get_posts(
			array(
				'post_type' => self::POST_TYPE,
				'post_status' => 'publish',
				'posts_per_page' => self::MAX_REVIEWS,
				'orderby' => 'date',
				'order' => 'DESC',
				'no_found_rows' => true,
				'update_post_meta_cache' => true,
				'meta_query' => array(
					array( 'key' => '_mltr_tool', 'value' => self::TOOL_SLUG ),
					array( 'key' => '_mltr_reviewer_type', 'value' => 'tool_user' ),
				),
			)
		);
		$developer_posts = get_posts(
			array(
				'post_type' => self::POST_TYPE,
				'post_status' => 'publish',
				'posts_per_page' => self::MAX_REVIEWS,
				'orderby' => 'date',
				'order' => 'DESC',
				'no_found_rows' => true,
				'update_post_meta_cache' => true,
				'meta_query' => array(
					array( 'key' => '_mltr_tool', 'value' => self::TOOL_SLUG ),
					array( 'key' => '_mltr_reviewer_type', 'value' => 'developer_qa' ),
				),
			)
		);

		$ratings_by_post = self::get_review_ratings( $user_posts );

		$user_reviews = array();
		$developer_notes = array();
		foreach ( $user_posts as $post ) {
			$rating = isset( $ratings_by_post[ $post->ID ] ) ? $ratings_by_post[ $post->ID ] : 0;
			if ( $rating < 1 || $rating > 5 ) {
				continue;
			}
			$name = get_post_meta( $post->ID, '_mltr_reviewer_name', true );
			$body = wp_strip_all_tags( $post->post_content, true );
			$user_reviews[] = array(
				'name' => $name ? $name : 'Tool user',
				'rating' => $rating,
				'body' => $body,
				'date' => get_the_date( 'c', $post ),
			);
		}
		foreach ( $developer_posts as $post ) {
			$name = get_post_meta( $post->ID, '_mltr_reviewer_name', true );
			$body = wp_strip_all_tags( $post->post_content, true );
			$developer_notes[] = array(
				'name' => $name ? $name : 'Developer / QA contributor',
				'body' => $body,
				'date' => get_the_date( 'c', $post ),
			);
		}
		$data = array(
			'summary' => $summary,
			'reviews' => $user_reviews,
			'developer_feedback' => $developer_notes,
			'schema' => self::build_software_schema( $user_reviews, $summary ),
		);
		return self::response( $data );
	}

	private static function build_software_schema( $reviews, $summary ) {
		if ( empty( $reviews ) || empty( $summary['count'] ) || empty( $summary['average'] ) ) {
			return null;
		}

		$review_schema = array();

		foreach ( $reviews as $review ) {
			$review_schema[] = array(
				'@type'         => 'Review',
				'author'        => array(
					'@type' => 'Person',
					'name'  => $review['name'],
				),
				'datePublished' => $review['date'],
				'reviewBody'    => $review['body'],
				'reviewRating'  => array(
					'@type'       => 'Rating',
					'ratingValue' => $review['rating'],
					'bestRating'  => 5,
					'worstRating' => 1,
				),
			);
		}

		return array(
			'@context'          => 'https://schema.org',
			'@type'             => 'SoftwareApplication',
			'@id'               => self::TOOL_URL . '#softwareapplication',
			'name'              => self::TOOL_NAME,
			'url'               => self::TOOL_URL,
			'description'       => 'A free browser-based technical SEO checker for inspecting 13 source-level signals on one page, with local HTML inspection and a PDF report.',
			'applicationCategory'=> 'BusinessApplication',
			'operatingSystem'   => 'Web',
			'provider'          => array(
				'@id' => 'https://marketlatch.com/#organization',
			),
			'offers'            => array(
				'@type'         => 'Offer',
				'price'         => 0,
				'priceCurrency' => 'USD',
			),
			'aggregateRating'   => array(
				'@type'       => 'AggregateRating',
				'ratingValue' => $summary['average'],
				'ratingCount' => $summary['count'],
				'reviewCount' => $summary['count'],
				'bestRating'  => 5,
				'worstRating' => 1,
			),
			'review'            => $review_schema,
		);
	}

	private static function origin_is_same_site() {
		$origin = get_http_origin();
		if ( empty( $origin ) ) {
			return false;
		}
		$origin_parts = wp_parse_url( $origin );
		$site_parts = wp_parse_url( home_url( '/' ) );
		if ( ! is_array( $origin_parts ) || ! is_array( $site_parts ) || empty( $origin_parts['scheme'] ) || empty( $origin_parts['host'] ) || empty( $site_parts['scheme'] ) || empty( $site_parts['host'] ) ) {
			return false;
		}
		if ( isset( $origin_parts['user'] ) || isset( $origin_parts['pass'] ) || isset( $origin_parts['query'] ) || isset( $origin_parts['fragment'] ) || ( isset( $origin_parts['path'] ) && '' !== $origin_parts['path'] && '/' !== $origin_parts['path'] ) ) {
			return false;
		}
		$origin_scheme = strtolower( $origin_parts['scheme'] );
		$site_scheme = strtolower( $site_parts['scheme'] );
		if ( ! in_array( $origin_scheme, array( 'http', 'https' ), true ) || $origin_scheme !== $site_scheme ) {
			return false;
		}
		$origin_port = isset( $origin_parts['port'] ) ? (int) $origin_parts['port'] : ( 'https' === $origin_scheme ? 443 : 80 );
		$site_port = isset( $site_parts['port'] ) ? (int) $site_parts['port'] : ( 'https' === $site_scheme ? 443 : 80 );
		return strtolower( $origin_parts['host'] ) === strtolower( $site_parts['host'] ) && $origin_port === $site_port;
	}

    private static function get_raw_option_value( $option_name ) {
        global $wpdb;
        return $wpdb->get_var(
            $wpdb->prepare(
                "SELECT option_value FROM {$wpdb->options} WHERE option_name = %s LIMIT 1",
                $option_name
            )
        );
    }

    private static function delete_lock_if_value_matches( $option_name, $expected_raw_value ) {
        if ( ! is_string( $expected_raw_value ) || '' === $expected_raw_value ) {
            return false;
        }

        global $wpdb;
        $deleted = $wpdb->query(
            $wpdb->prepare(
                "DELETE FROM {$wpdb->options} WHERE option_name = %s AND BINARY option_value = BINARY %s",
                $option_name,
                $expected_raw_value
            )
        );
        if ( 1 !== (int) $deleted ) {
            return false;
        }

        // Direct SQL bypasses the Options API, so invalidate its related caches.
        wp_cache_delete( $option_name, 'options' );
        wp_cache_delete( 'notoptions', 'options' );
        wp_cache_delete( 'alloptions', 'options' );
        return true;
    }

    private static function rate_limit_passes() {
        $remote_addr = isset( $_SERVER['REMOTE_ADDR'] ) ? trim( (string) wp_unslash( $_SERVER['REMOTE_ADDR'] ) ) : '';
        if ( '' === $remote_addr || ! filter_var( $remote_addr, FILTER_VALIDATE_IP ) ) {
            return false;
        }
        $identifier = hash_hmac( 'sha256', $remote_addr, wp_salt( 'auth' ) );
        $key = 'mltr_rl_' . $identifier;
        $lock_key = '_mltr_lock_' . $identifier;
        $lock_token = wp_generate_uuid4();
        $lock_data = array( 'token' => $lock_token, 'created' => time() );

        // add_option() is atomic because option_name is unique. A stale lock is
        // removed only when its exact database value still matches what we read.
        if ( ! add_option( $lock_key, $lock_data, '', false ) ) {
            $existing_lock_raw = self::get_raw_option_value( $lock_key );
            $existing_lock = null === $existing_lock_raw ? null : maybe_unserialize( $existing_lock_raw );
            if ( is_array( $existing_lock ) && ! empty( $existing_lock['created'] ) && (int) $existing_lock['created'] < time() - self::RATE_LIMIT_LOCK_STALE_AFTER ) {
                if ( ! self::delete_lock_if_value_matches( $lock_key, $existing_lock_raw ) ) {
                    return false;
                }
                if ( ! add_option( $lock_key, $lock_data, '', false ) ) {
                    return false;
                }
            } else {
                return false;
            }
        }

        try {
            $count = (int) get_transient( $key );
            if ( $count >= self::RATE_LIMIT ) {
                return false;
            }
            set_transient( $key, $count + 1, HOUR_IN_SECONDS );
            return true;
        } finally {
            $current_lock_raw = self::get_raw_option_value( $lock_key );
            $current_lock = null === $current_lock_raw ? null : maybe_unserialize( $current_lock_raw );
            if ( is_array( $current_lock ) && isset( $current_lock['token'] ) && hash_equals( $lock_token, (string) $current_lock['token'] ) ) {
                self::delete_lock_if_value_matches( $lock_key, $current_lock_raw );
            }
        }
    }

	public static function submit_review( WP_REST_Request $request ) {
		if ( ! self::origin_is_same_site() ) {
			return self::response( array( 'message' => 'This review could not be submitted from this origin.' ), 403 );
		}
		// Enforce the raw-byte ceiling before decoding untrusted JSON.
		$raw_body = $request->get_body();
		if ( strlen( $raw_body ) > self::MAX_BODY_BYTES ) {
			return self::response( array( 'message' => 'The submission is too large. Please shorten your feedback.' ), 413 );
		}
		$content_type = (string) $request->get_header( 'content-type' );
		if ( false === stripos( $content_type, 'application/json' ) ) {
			return self::response( array( 'message' => 'The submission must use the JSON format.' ), 415 );
		}
		$params = json_decode( $raw_body, true );
		if ( JSON_ERROR_NONE !== json_last_error() || ! is_array( $params ) ) {
			return self::response( array( 'message' => 'The submission format was not valid.' ), 400 );
		}
		$string_fields = array( 'name', 'review', 'reviewer_type', 'company_website' );
		foreach ( $string_fields as $field ) {
			if ( ! isset( $params[ $field ] ) || ! is_string( $params[ $field ] ) ) {
				return self::response( array( 'message' => 'One or more submission fields have an invalid format.' ), 400 );
			}
		}
		if ( ! isset( $params['consent'] ) || true !== $params['consent'] || ! isset( $params['rating'] ) || ! is_int( $params['rating'] ) ) {
			return self::response( array( 'message' => 'Please complete the consent and rating fields.' ), 400 );
		}
		if ( '' !== trim( $params['company_website'] ) ) {
			return self::response( array( 'message' => 'The submission could not be accepted.' ), 400 );
		}
		$name = trim( sanitize_text_field( $params['name'] ) );
		$body = trim( sanitize_textarea_field( $params['review'] ) );
		$type = sanitize_key( $params['reviewer_type'] );
		if ( strlen( $name ) < 2 || strlen( $name ) > 60 ) {
			return self::response( array( 'message' => 'Enter a display name between 2 and 60 characters.' ), 400 );
		}
		if ( strlen( $body ) < 30 || strlen( $body ) > 1500 ) {
			return self::response( array( 'message' => 'Feedback must be between 30 and 1,500 characters.' ), 400 );
		}
		if ( ! in_array( $type, array( 'tool_user', 'developer_qa' ), true ) ) {
			return self::response( array( 'message' => 'Choose whether you used or helped test the tool.' ), 400 );
		}
		$rating = 0;
		if ( 'tool_user' === $type ) {
			$rating = $params['rating'];
			if ( $rating < 1 || $rating > 5 ) {
				return self::response( array( 'message' => 'Select a rating from 1 to 5 stars.' ), 400 );
			}
		} elseif ( 0 !== $params['rating'] ) {
			return self::response( array( 'message' => 'Developer / QA feedback must not include a user rating.' ), 400 );
		}
		if ( ! self::rate_limit_passes() ) {
			return self::response( array( 'message' => 'Too many submissions from this connection. Please try again later.' ), 429 );
		}
		$title = ( 'developer_qa' === $type ? 'Developer / QA feedback — ' : 'Tool user review — ' ) . $name;
		$post_id = wp_insert_post(
			array(
				'post_type' => self::POST_TYPE,
				'post_status' => 'pending',
				'post_title' => $title,
				'post_content' => $body,
			),
			true
		);
		if ( is_wp_error( $post_id ) ) {
			return self::response( array( 'message' => 'WordPress could not save this submission. Please try again later.' ), 500 );
		}
		update_post_meta( $post_id, '_mltr_tool', self::TOOL_SLUG );
		update_post_meta( $post_id, '_mltr_reviewer_name', $name );
		update_post_meta( $post_id, '_mltr_reviewer_type', $type );
		update_post_meta( $post_id, '_mltr_rating', $rating );
		update_post_meta( $post_id, '_mltr_consent_given', '1' );
		update_post_meta( $post_id, '_mltr_consent_version', self::CONSENT_VERSION );
		update_post_meta( $post_id, '_mltr_consent_text', self::CONSENT_TEXT );
		update_post_meta( $post_id, '_mltr_consent_at_utc', current_time( 'mysql', true ) );
		return self::response(
			array( 'message' => 'Thank you. Your feedback has been received and will appear after MarketLatch moderation.' ),
			202
		);
	}

	public static function admin_columns( $columns ) {
		$columns['mltr_reviewer_type'] = 'Feedback type';
		$columns['mltr_rating']        = 'Rating';
		return $columns;
	}

	public static function render_admin_column( $column, $post_id ) {
		if ( 'mltr_reviewer_type' === $column ) {
			$type = get_post_meta( $post_id, '_mltr_reviewer_type', true );
			echo esc_html( 'developer_qa' === $type ? 'Developer / QA feedback' : 'Tool user review' );
		}

		if ( 'mltr_rating' === $column ) {
			$type   = get_post_meta( $post_id, '_mltr_reviewer_type', true );
			$rating = (int) get_post_meta( $post_id, '_mltr_rating', true );
			echo esc_html( 'tool_user' === $type && $rating ? $rating . ' / 5' : 'Not included' );
		}
	}

	public static function add_admin_meta_box() {
		add_meta_box(
			'mltr_review_details',
			'Review moderation details',
			array( __CLASS__, 'render_admin_meta_box' ),
			self::POST_TYPE,
			'side',
			'high'
		);
	}

	public static function render_admin_meta_box( $post ) {
		$name = get_post_meta( $post->ID, '_mltr_reviewer_name', true );
		$type = get_post_meta( $post->ID, '_mltr_reviewer_type', true );
		$tool = get_post_meta( $post->ID, '_mltr_tool', true );
		$rating = (int) get_post_meta( $post->ID, '_mltr_rating', true );
		$consent_given = get_post_meta( $post->ID, '_mltr_consent_given', true );
		$consent_version = get_post_meta( $post->ID, '_mltr_consent_version', true );
		$consent_text = get_post_meta( $post->ID, '_mltr_consent_text', true );
		$consent_at_utc = get_post_meta( $post->ID, '_mltr_consent_at_utc', true );

		echo '<p><strong>Display name:</strong><br>' . esc_html( $name ) . '</p>';
		echo '<p><strong>Feedback type:</strong><br>' . esc_html( 'developer_qa' === $type ? 'Developer / QA feedback' : 'Tool user review' ) . '</p>';
		echo '<p><strong>Rating:</strong><br>' . esc_html( 'tool_user' === $type && $rating ? $rating . ' / 5' : 'Not counted in user rating' ) . '</p>';
		echo '<p><strong>Tool:</strong><br>' . esc_html( $tool ) . '</p>';
		if ( '1' === $consent_given && $consent_version && $consent_at_utc ) {
			echo '<p><strong>Publication consent:</strong><br>' . esc_html( 'Recorded (' . $consent_version . ') at ' . $consent_at_utc . ' UTC' ) . '</p>';
			echo '<p><strong>Consent wording recorded:</strong><br>' . esc_html( $consent_text ) . '</p>';
		} else {
			echo '<p><strong>Publication consent:</strong><br>No recorded consent snapshot. Do not publish until the consent record has been reviewed.</p>';
		}
		echo '<p>Submissions remain pending until an administrator publishes them. The reviewer role is self-reported and should be checked before publication. Developer / QA feedback does not add to the public user star average or SoftwareApplication review schema.</p>';
	}
}

MarketLatch_Tool_Reviews::init();
