<?php
/**
 * Focused regression tests for the MarketLatch review-plugin rate-limit lock.
 * This is a lightweight WordPress API/DB harness, not a full WordPress integration test.
 */

define( 'ABSPATH', __DIR__ );
define( 'ARRAY_A', 'ARRAY_A' );
define( 'HOUR_IN_SECONDS', 3600 );

class TestWpdb {
    public $options = 'wp_options';
    public $postmeta = 'wp_postmeta';
    public $rows = array();
    public $results = array();
    public $last_query = '';
    public $after_next_get_var = null;

    public function prepare( $query, ...$args ) {
        foreach ( $args as $arg ) {
            $replacement = "'" . addslashes( (string) $arg ) . "'";
            $position = strpos( $query, '%s' );
            if ( false === $position ) {
                throw new RuntimeException( 'Unexpected placeholder count in test query.' );
            }
            $query = substr_replace( $query, $replacement, $position, 2 );
        }
        return $query;
    }

    public function get_var( $query ) {
        $this->last_query = $query;
        if ( ! preg_match( "/option_name\s*=\s*'([^']*)'/", $query, $matches ) ) {
            throw new RuntimeException( 'Unable to parse option name from test SELECT.' );
        }
        $name = stripslashes( $matches[1] );
        $value = array_key_exists( $name, $this->rows ) ? $this->rows[ $name ] : null;
        if ( is_callable( $this->after_next_get_var ) ) {
            $callback = $this->after_next_get_var;
            $this->after_next_get_var = null;
            $callback( $name, $value );
        }
        return $value;
    }

    public function query( $query ) {
        $this->last_query = $query;
        if ( ! preg_match( "/option_name\s*=\s*'([^']*)'\s+AND\s+BINARY\s+option_value\s*=\s*BINARY\s+'([^']*)'/", $query, $matches ) ) {
            throw new RuntimeException( 'Unable to parse conditional DELETE query.' );
        }
        $name = stripslashes( $matches[1] );
        $expected = stripslashes( $matches[2] );
        if ( array_key_exists( $name, $this->rows ) && $this->rows[ $name ] === $expected ) {
            unset( $this->rows[ $name ] );
            return 1;
        }
        return 0;
    }

    public function get_results( $query, $format = null ) {
        $this->last_query = $query;
        return $this->results;
    }
}

function register_activation_hook( $file, $callback ) {}
function add_action( ...$args ) {}
function add_filter( ...$args ) {}
function wp_cache_delete( $key, $group = '' ) { return true; }
function wp_salt( $scheme = 'auth' ) { return 'marketlatch-test-salt'; }
function wp_unslash( $value ) { return $value; }
function wp_generate_uuid4() {
    $GLOBALS['test_uuid_counter']++;
    return sprintf( '00000000-0000-4000-8000-%012d', $GLOBALS['test_uuid_counter'] );
}
function maybe_unserialize( $value ) {
    if ( ! is_string( $value ) ) {
        return $value;
    }
    $decoded = @unserialize( $value );
    return false === $decoded && 'b:0;' !== $value ? $value : $decoded;
}
function add_option( $name, $value, $deprecated = '', $autoload = true ) {
    global $wpdb;
    if ( array_key_exists( $name, $wpdb->rows ) ) {
        return false;
    }
    $wpdb->rows[ $name ] = serialize( $value );
    return true;
}
function get_transient( $key ) {
    return array_key_exists( $key, $GLOBALS['test_transients'] ) ? $GLOBALS['test_transients'][ $key ] : false;
}
function set_transient( $key, $value, $expiration = 0 ) {
    $GLOBALS['test_transients'][ $key ] = $value;
    return true;
}
function wp_list_pluck( $list, $field ) {
    $values = array();
    foreach ( $list as $item ) {
        $values[] = is_object( $item ) ? $item->{$field} : $item[ $field ];
    }
    return $values;
}
function absint( $value ) { return abs( (int) $value ); }

$GLOBALS['wpdb'] = new TestWpdb();
$GLOBALS['test_transients'] = array();
$GLOBALS['test_uuid_counter'] = 0;
$_SERVER['REMOTE_ADDR'] = '8.8.8.8';

require dirname( __DIR__ ) . '/wordpress-plugin/marketlatch-tool-reviews/marketlatch-tool-reviews.php';

function reset_test_state() {
    $GLOBALS['wpdb'] = new TestWpdb();
    $GLOBALS['test_transients'] = array();
    $GLOBALS['test_uuid_counter'] = 0;
    $_SERVER['REMOTE_ADDR'] = '8.8.8.8';
}

function test_rate_limit_passes() {
    $method = new ReflectionMethod( 'MarketLatch_Tool_Reviews', 'rate_limit_passes' );
    $method->setAccessible( true );
    return $method->invoke( null );
}

function test_review_ratings( $posts ) {
    $method = new ReflectionMethod( 'MarketLatch_Tool_Reviews', 'get_review_ratings' );
    $method->setAccessible( true );
    return $method->invoke( null, $posts );
}

$tests = 0;
$failures = 0;
function check_test( $condition, $name ) {
    global $tests, $failures;
    $tests++;
    if ( $condition ) {
        echo "PASS {$name}\n";
    } else {
        $failures++;
        echo "FAIL {$name}\n";
    }
}

reset_test_state();
check_test( true === test_rate_limit_passes(), 'A normal request obtains and releases its lock' );
$counter_key = 'mltr_rl_' . hash_hmac( 'sha256', '8.8.8.8', wp_salt( 'auth' ) );
check_test( 1 === $GLOBALS['test_transients'][ $counter_key ], 'A normal request increments the hourly counter once' );
check_test( 0 === count( $GLOBALS['wpdb']->rows ), 'A normal request leaves no lock option behind' );

reset_test_state();
$counter_key = 'mltr_rl_' . hash_hmac( 'sha256', '8.8.8.8', wp_salt( 'auth' ) );
$GLOBALS['test_transients'][ $counter_key ] = 5;
check_test( false === test_rate_limit_passes(), 'A request at the configured limit is rejected' );
check_test( 0 === count( $GLOBALS['wpdb']->rows ), 'A rejected request still releases its own lock' );

reset_test_state();
$lock_key = '_mltr_lock_' . hash_hmac( 'sha256', '8.8.8.8', wp_salt( 'auth' ) );
$GLOBALS['wpdb']->rows[ $lock_key ] = serialize( array( 'token' => 'expired-token', 'created' => time() - 60 ) );
check_test( true === test_rate_limit_passes(), 'An expired lock can be recovered' );
check_test( 0 === count( $GLOBALS['wpdb']->rows ), 'Successful stale-lock recovery leaves no lock option behind' );

reset_test_state();
$lock_key = '_mltr_lock_' . hash_hmac( 'sha256', '8.8.8.8', wp_salt( 'auth' ) );
$replacement_raw = serialize( array( 'token' => 'concurrent-replacement', 'created' => time() ) );
$GLOBALS['wpdb']->rows[ $lock_key ] = serialize( array( 'token' => 'expired-token', 'created' => time() - 60 ) );
$GLOBALS['wpdb']->after_next_get_var = function ( $name, $value ) use ( $lock_key, $replacement_raw ) {
    if ( $lock_key === $name ) {
        $GLOBALS['wpdb']->rows[ $lock_key ] = $replacement_raw;
    }
};
check_test( false === test_rate_limit_passes(), 'Stale-lock recovery fails closed when another worker replaces the lock after the read' );
check_test( $replacement_raw === $GLOBALS['wpdb']->rows[ $lock_key ], 'Stale-lock recovery never deletes a replacement lock' );

reset_test_state();
$lock_key = '_mltr_lock_' . hash_hmac( 'sha256', '8.8.8.8', wp_salt( 'auth' ) );
$replacement_raw = serialize( array( 'token' => 'new-owner-token', 'created' => time() ) );
$GLOBALS['wpdb']->after_next_get_var = function ( $name, $value ) use ( $lock_key, $replacement_raw ) {
    if ( $lock_key === $name ) {
        $GLOBALS['wpdb']->rows[ $lock_key ] = $replacement_raw;
    }
};
check_test( true === test_rate_limit_passes(), 'The request can complete when a new lock appears during its release read' );
check_test( $replacement_raw === $GLOBALS['wpdb']->rows[ $lock_key ], 'Lock release preserves a replacement created between read and conditional delete' );

reset_test_state();
$GLOBALS['wpdb']->results = array( array( 'post_id' => '77', 'rating' => '5' ) );
$ratings = test_review_ratings( array( (object) array( 'ID' => 77 ) ) );
check_test( array( 77 => 5 ) === $ratings, 'Displayed review ratings are mapped from the deterministic aggregate query' );
check_test( false !== strpos( $GLOBALS['wpdb']->last_query, 'MAX(CAST(meta_value AS UNSIGNED))' ), 'Per-review rating query uses the same MAX(valid rating) rule as the summary' );
check_test( array() === test_review_ratings( array() ), 'No review posts produces an empty rating map without querying metadata' );

echo "\n" . ( $tests - $failures ) . "/{$tests} plugin lock/rating regression checks passed.\n";
if ( $failures > 0 ) {
    exit( 1 );
}
