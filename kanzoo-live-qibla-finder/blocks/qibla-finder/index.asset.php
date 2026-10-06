<?php
/**
 * Dependencies and version of the block editor script (index.js has no build step).
 *
 * @package KanzooGlobal\LiveQiblaFinder
 */

defined( 'ABSPATH' ) || exit;

return array(
	'dependencies' => array( 'shortcode', 'wp-block-editor', 'wp-blocks', 'wp-components', 'wp-element', 'wp-i18n', 'wp-server-side-render' ),
	'version'      => (string) filemtime( __DIR__ . '/index.js' ),
);
