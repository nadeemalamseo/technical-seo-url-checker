<?php
/**
 * Front controller for the future /free-seo-tools/ directory page.
 *
 * It lets WordPress resolve /free-seo-tools/ as a normal page when one is
 * published later. Static child tools (each with their own index.html)
 * continue to load directly from their subdirectories.
 */

if ( ! defined( 'WP_USE_THEMES' ) ) {
	define( 'WP_USE_THEMES', true );
}

require dirname( __DIR__ ) . '/wp-blog-header.php';
