/**
 * Live Qibla Finder - block editor integration.
 *
 * Plain JavaScript (no build step). The block is dynamic: the front end and the editor preview
 * are rendered on the server by the same code as the [qibla_finder] shortcode.
 */
(function (wp) {
	'use strict';

	var el = wp.element.createElement;
	var __ = wp.i18n.__;
	var _x = wp.i18n._x;
	var blocks = wp.blocks;
	var be = wp.blockEditor;
	var c = wp.components;
	var ServerSideRender = wp.serverSideRender;
	var NAME = 'kanzoo/qibla-finder';
	var HIDE_HEADER = /^(no|false|0|off|hide)$/i;

	/** Compass with the Kaaba marker, matching the finder's own dial. */
	var icon = el('svg', { viewBox: '0 0 24 24', xmlns: 'http://www.w3.org/2000/svg', 'aria-hidden': true, focusable: false },
		el('circle', { cx: 12, cy: 12, r: 9.25, fill: 'none', stroke: 'currentColor', strokeWidth: 1.5 }),
		el('rect', { x: 9.75, y: 5, width: 4.5, height: 4.5, rx: 0.5, fill: 'currentColor' }),
		el('path', { d: 'M12 9.5v5', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' }),
		el('circle', { cx: 12, cy: 15.5, r: 1.5, fill: 'currentColor' })
	);

	/** Block attributes from [qibla_finder title="..." header="no"] attributes. */
	function fromShortcodeAttrs(named) {
		named = named || {};
		return {
			title: named.title || '',
			showHeader: !HIDE_HEADER.test(String(named.header || '').trim())
		};
	}

	function Edit(props) {
		var a = props.attributes;
		var set = props.setAttributes;

		return el('div', be.useBlockProps(),
			el(be.InspectorControls, null,
				el(c.PanelBody, { title: _x('Heading', 'block settings panel for the title above the finder', 'kanzoo-live-qibla-finder') },
					el(c.ToggleControl, {
						label: __('Show title and introduction', 'kanzoo-live-qibla-finder'),
						help: __('Turn off if the page already has its own heading.', 'kanzoo-live-qibla-finder'),
						checked: a.showHeader,
						onChange: function (value) { set({ showHeader: value }); },
						__nextHasNoMarginBottom: true
					}),
					a.showHeader && el(c.TextControl, {
						label: __('Title', 'kanzoo-live-qibla-finder'),
						help: __('Leave empty to use the default title.', 'kanzoo-live-qibla-finder'),
						value: a.title,
						placeholder: __('Qibla Finder', 'kanzoo-live-qibla-finder'),
						onChange: function (value) { set({ title: value }); },
						__next40pxDefaultSize: true,
						__nextHasNoMarginBottom: true
					})
				),
				el(c.PanelBody, { title: __('Site-wide settings', 'kanzoo-live-qibla-finder'), initialOpen: false },
					el('p', null, __('Alignment tolerance, readouts, calibration tips, place search and statistics apply to every finder on the site.', 'kanzoo-live-qibla-finder')),
					el(c.ExternalLink, { href: 'options-general.php?page=kzqf' }, __('Open Qibla Finder settings', 'kanzoo-live-qibla-finder'))
				)
			),
			el(c.Disabled, null,
				el(ServerSideRender, { block: NAME, attributes: a })
			)
		);
	}

	blocks.registerBlockType(NAME, {
		icon: icon,
		edit: Edit,
		save: function () {
			return null;
		},
		transforms: {
			from: [
				{
					// Pasting or typing [qibla_finder ...] in the editor.
					type: 'shortcode',
					tag: 'qibla_finder',
					attributes: {
						title: {
							type: 'string',
							shortcode: function (attrs) { return fromShortcodeAttrs(attrs.named).title; }
						},
						showHeader: {
							type: 'boolean',
							shortcode: function (attrs) { return fromShortcodeAttrs(attrs.named).showHeader; }
						}
					}
				},
				{
					// Existing Shortcode blocks that contain [qibla_finder].
					type: 'block',
					blocks: ['core/shortcode'],
					isMatch: function (attrs) {
						return !!(attrs && attrs.text && wp.shortcode.next('qibla_finder', attrs.text));
					},
					transform: function (attrs) {
						var found = wp.shortcode.next('qibla_finder', attrs.text);
						return blocks.createBlock(NAME, fromShortcodeAttrs(found && found.shortcode.attrs.named));
					}
				}
			]
		}
	});
}(window.wp));
