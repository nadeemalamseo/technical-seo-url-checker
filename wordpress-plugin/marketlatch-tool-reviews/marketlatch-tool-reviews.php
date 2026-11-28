<?php
/**
 * Plugin Name: MarketLatch Tool Reviews
 * Description: Moderated reviews and developer feedback for MarketLatch static tools.
 * Version: 1.0.0
 * Author: MarketLatch
 * License: GPL-2.0-or-later
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final class MarketLatch_Tool_Reviews {
	const VERSION      = '1.0.0';
	const POST_TYPE    = 'ml_tool_review';
	const REST_NS      = 'marketlatch/v1';
	const TOOL_SLUG    = 'technical-seo-url-checker';
	const TOOL_URL     = 'https://marketlatch.com/free-seo-tools/technical-seo-url-checker/';
	const TOOL_NAME    = 'MarketLatch Technical SEO URL Checker';
	const MAX_REVIEWS  = 40;
	const RATE_LIMIT   = 5;

	public static function init() {
		add_action( 'init', array( __CLASS__, 'register_post_type' ) );
		add_action( 'rest_api_init', array( __CLASS__, 'register_routes' ) );
		add_filter( 'manage_' . self::POST_TYPE . '_posts_columns', array( __CLASS__, 'admin_columns' ) );
		add_action( 'manage_' . self::POST_TYPE . '_posts_custom_column', array( __CLASS__, 'render_admin_column' ), 10, 2 );
		add_action( 'add_meta_boxes_' . self::POST_TYPE, array( __CLASS__, 'add_admin_meta_box' ) );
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
				'capability_type'     => 'post',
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

	public static function get_reviews() {
		// Count every approved user review so the displayed average stays accurate
		// as the archive grows. Only the latest MAX_REVIEWS are returned to visitors.
		$all_user_review_ids = get_posts(
			array(
				'post_type'              => self::POST_TYPE,
				'post_status'            => 'publish',
				'posts_per_page'         => -1,
				'fields'                 => 'ids',
				'no_found_rows'          => true,
				'update_post_meta_cache' => false,
				'update_post_term_cache' => false,
				'meta_query'             => array(
					array(
						'key'   => '_mltr_tool',
						'value' => self::TOOL_SLUG,
				),
					array(
						'key'   => '_mltr_reviewer_type',
						'value' => 'tool_user',
				),
			),
		)
		);

		$user_posts = get_posts(
			array(
				'post_type'              => self::POST_TYPE,
				'post_status'            => 'publish',
				'posts_per_page'         => self::MAX_REVIEWS,
				'orderby'                => 'date',
				'order'                  => 'DESC',
				'no_found_rows'          => true,
				'update_post_meta_cache' => true,
				'meta_query'             => array(
					array(
						'key'   => '_mltr_tool',
						'value' => self::TOOL_SLUG,
				),
					array(
						'key'   => '_mltr_reviewer_type',
					'value' => 'tool_user',
				),
			),
		)
		);

		$developer_posts = get_posts(
			array(
				'post_type'              => self::POST_TYPE,
				'post_status'            => 'publish',
				'posts_per_page'         => self::MAX_REVIEWS,
				'orderby'                => 'date',
				'order'                  => 'DESC',
				'no_found_rows'          => true,
				'update_post_meta_cache' => true,
				'meta_query'             => array(
					array(
						'key'   => '_mltr_tool',
						'value' => self::TOOL_SLUG,
					),
					array(
						'key'   => '_mltr_reviewer_type',
						'value' => 'developer_qa',
					),
				),
			)
		);

		$user_reviews     = array();
		$developer_notes  = array();
		$rating_total = 0;
		$rating_count = 0;

		foreach ( $all_user_review_ids as $review_id ) {
			$rating = (int) get_post_meta( $review_id, '_mltr_rating', true );
			if ( $rating >= 1 && $rating <= 5 ) {
				$rating_total += $rating;
				$rating_count++;
			}
		}

		foreach ( $user_posts as $post ) {
			$rating = (int) get_post_meta( $post->ID, '_mltr_rating', true );
			if ( $rating < 1 || $rating > 5 ) {
				continue;
			}

			$name = get_post_meta( $post->ID, '_mltr_reviewer_name', true );
			$body = wp_strip_all_tags( $post->post_content, true );

			$user_reviews[] = array(
				'name'   => $name ? $name : 'Tool user',
				'rating' => $rating,
				'body'   => $body,
				'date'   => get_the_date( 'c', $post ),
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

		$summary = array(
			'count'   => $rating_count,
			'average' => $rating_count ? round( $rating_total / $rating_count, 1 ) : null,
		);

		$data = array(
			'summary'           => $summary,
			'reviews'           => $user_reviews,
			'developer_feedback'=> $developer_notes,
			'schema'            => self::build_software_schema( $user_reviews, $summary ),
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
				'price'         => '0',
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

		$origin_host = wp_parse_url( $origin, PHP_URL_HOST );
		$site_host   = wp_parse_url( home_url( '/' ), PHP_URL_HOST );

		return $origin_host && $site_host && strtolower( $origin_host ) === strtolower( $site_host );
	}

	private static function rate_limit_passes() {
		$remote_addr = isset( $_SERVER['REMOTE_ADDR'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REMOTE_ADDR'] ) ) : '';
		if ( '' === $remote_addr ) {
			return false;
		}

		$key   = 'mltr_rl_' . hash_hmac( 'sha256', $remote_addr, wp_salt( 'auth' ) );
		$count = (int) get_transient( $key );

		if ( $count >= self::RATE_LIMIT ) {
			return false;
		}

		set_transient( $key, $count + 1, HOUR_IN_SECONDS );
		return true;
	}

	public static function submit_review( WP_REST_Request $request ) {
		if ( ! self::origin_is_same_site() ) {
			return self::response(
				array( 'message' => 'This review could not be submitted from this origin.' ),
				403
			);
		}

		$params = $request->get_json_params();
		if ( ! is_array( $params ) ) {
			return self::response( array( 'message' => 'The submission format was not valid.' ), 400 );
		}

		$honeypot = isset( $params['company_website'] ) ? trim( (string) $params['company_website'] ) : '';
		if ( '' !== $honeypot ) {
			return self::response( array( 'message' => 'The submission could not be accepted.' ), 400 );
		}

		$started_at = isset( $params['form_started_at'] ) ? absint( $params['form_started_at'] ) : 0;
		$now_ms     = (int) round( microtime( true ) * 1000 );
		$elapsed    = $started_at ? $now_ms - $started_at : 0;
		if ( $elapsed < 3000 || $elapsed > DAY_IN_SECONDS * 1000 ) {
			return self::response( array( 'message' => 'Please reload the form and try again.' ), 400 );
		}

		if ( ! self::rate_limit_passes() ) {
			return self::response(
				array( 'message' => 'Too many submissions from this connection. Please try again later.' ),
				429
			);
		}

		$name = isset( $params['name'] ) ? sanitize_text_field( $params['name'] ) : '';
		$name = trim( $name );
		$body = isset( $params['review'] ) ? sanitize_textarea_field( $params['review'] ) : '';
		$body = trim( $body );

		if ( strlen( $request->get_body() ) > 10000 ) {
			return self::response( array( 'message' => 'The submission is too large. Please shorten your feedback.' ), 413 );
		}
		$type = isset( $params['reviewer_type'] ) ? sanitize_key( $params['reviewer_type'] ) : '';
		$consent = ! empty( $params['consent'] );

		if ( strlen( $name ) < 2 || strlen( $name ) > 60 ) {
			return self::response( array( 'message' => 'Enter a display name between 2 and 60 characters.' ), 400 );
		}

		if ( strlen( $body ) < 30 || strlen( $body ) > 1500 ) {
			return self::response( array( 'message' => 'Feedback must be between 30 and 1,500 characters.' ), 400 );
		}

		if ( ! in_array( $type, array( 'tool_user', 'developer_qa' ), true ) ) {
			return self::response( array( 'message' => 'Choose whether you used or helped test the tool.' ), 400 );
		}

		if ( ! $consent ) {
			return self::response( array( 'message' => 'Please confirm that your feedback may be published after moderation.' ), 400 );
		}

		$rating = 0;
		if ( 'tool_user' === $type ) {
			$rating = isset( $params['rating'] ) ? absint( $params['rating'] ) : 0;
			if ( $rating < 1 || $rating > 5 ) {
				return self::response( array( 'message' => 'Select a rating from 1 to 5 stars.' ), 400 );
			}
		}

		$title = ( 'developer_qa' === $type ? 'Developer / QA feedback — ' : 'Tool user review — ' ) . $name;
		$post_id = wp_insert_post(
			array(
				'post_type'    => self::POST_TYPE,
				'post_status'  => 'pending',
				'post_title'   => $title,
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

		return self::response(
			array(
				'message' => 'Thank you. Your feedback has been received and will appear after MarketLatch moderation.',
			),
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

		echo '<p><strong>Display name:</strong><br>' . esc_html( $name ) . '</p>';
		echo '<p><strong>Feedback type:</strong><br>' . esc_html( 'developer_qa' === $type ? 'Developer / QA feedback' : 'Tool user review' ) . '</p>';
		echo '<p><strong>Rating:</strong><br>' . esc_html( 'tool_user' === $type && $rating ? $rating . ' / 5' : 'Not counted in user rating' ) . '</p>';
		echo '<p><strong>Tool:</strong><br>' . esc_html( $tool ) . '</p>';
		echo '<p>Submissions remain pending until an administrator publishes them. The reviewer role is self-reported and should be checked before publication. Developer / QA feedback does not add to the public user star average or SoftwareApplication review schema.</p>';
	}
}

MarketLatch_Tool_Reviews::init();
