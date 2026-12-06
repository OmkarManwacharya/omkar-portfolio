/**
 * Front-end behaviour that markup alone cannot express:
 * the floating back-to-top button in the footer, the sticky header border
 * that appears on scroll, sections revealing as they scroll into view, and
 * closing the mobile menu when one of its same-page section links is used.
 */
(function () {
	'use strict';

	function backToTop() {
		var top = document.querySelector('.devflow-portfolio-totop');

		if (!top) {
			return;
		}

		var ticking = false;

		function update() {
			var y = window.pageYOffset || document.documentElement.scrollTop;
			top.classList.toggle('is-on', y > 700);
			ticking = false;
		}

		window.addEventListener('scroll', function () {
			if (!ticking) {
				window.requestAnimationFrame(update);
				ticking = true;
			}
		}, { passive: true });

		update();
	}

	// Show the sticky header's bottom border only once the page is scrolled.
	function headerScrollState() {
		var header = document.querySelector('.wp-site-blocks > header.wp-block-template-part');

		if (!header) {
			return;
		}

		var ticking = false;

		function update() {
			var y = window.pageYOffset || document.documentElement.scrollTop;
			header.classList.toggle('is-scrolled', y > 0);
			ticking = false;
		}

		window.addEventListener('scroll', function () {
			if (!ticking) {
				window.requestAnimationFrame(update);
				ticking = true;
			}
		}, { passive: true });

		update();
	}

	// Fade each section's content up as it scrolls into view. Grid, column, and
	// post-list items reveal one after another.
	//
	// Only full-width Group sections are animated: the front page sections, and
	// the same sections inside a page's content (the "Portfolio home" pattern on
	// a "Page (No Title)" page). Other post and page content is left alone, and
	// the hero is skipped wherever it sits. Anything already on screen when this
	// runs stays visible, so nothing above the fold flickers or delays the first
	// paint. Content is only hidden once this runs, and the effect is skipped
	// for reduced motion.
	function revealOnScroll() {
		if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
			return;
		}

		var groups = '.is-layout-grid, .wp-block-columns, .wp-block-post-template';
		var sections = document.querySelectorAll(
			'main > .wp-block-group.alignfull:not(.devflow-portfolio-hero-home), ' +
			'main > .wp-block-post-content > .wp-block-group.alignfull:not(.devflow-portfolio-hero-home)'
		);
		var candidates = [];

		Array.prototype.forEach.call(sections, function (section) {
			Array.prototype.forEach.call(section.children, function (child) {
				var group = child.matches(groups) ? child : child.querySelector(groups);

				if (!group) {
					candidates.push({ el: child, delay: 0 });
					return;
				}

				Array.prototype.forEach.call(group.children, function (item, index) {
					candidates.push({ el: item, delay: Math.min(index, 5) * 0.1 });
				});
			});
		});

		// Measure everything first, then write, so the browser lays out once.
		var viewportHeight = window.innerHeight || document.documentElement.clientHeight;
		var targets = candidates.filter(function (candidate) {
			return candidate.el.getBoundingClientRect().top >= viewportHeight;
		});

		if (!targets.length) {
			return;
		}

		var observer = new IntersectionObserver(function (entries) {
			entries.forEach(function (entry) {
				if (!entry.isIntersecting) {
					return;
				}

				var el = entry.target;
				var delay = parseFloat(el.style.getPropertyValue('--devflow-portfolio-reveal-delay')) || 0;

				observer.unobserve(el);
				el.classList.add('is-revealed');

				// Once the fade (0.7s plus the stagger delay) is done, drop the
				// helper classes so the element's own transitions and transforms
				// (hover effects) apply again.
				window.setTimeout(function () {
					el.classList.remove('devflow-portfolio-reveal', 'is-revealed');
					el.style.removeProperty('--devflow-portfolio-reveal-delay');
				}, (delay + 0.8) * 1000);
			});
		}, { rootMargin: '0px 0px -10% 0px' });

		targets.forEach(function (target) {
			if (target.delay) {
				target.el.style.setProperty('--devflow-portfolio-reveal-delay', target.delay + 's');
			}

			target.el.classList.add('devflow-portfolio-reveal');
			observer.observe(target.el);
		});
	}

	// The core overlay stays open after a same-page anchor link, covering the
	// section it should reveal. Close it first, then scroll to the target.
	function closeMenuOnAnchor() {
		document.addEventListener('click', function (event) {
			var link = event.target.closest('.wp-block-navigation__responsive-container.is-menu-open a[href*="#"]');

			if (!link || !link.hash || link.host !== window.location.host || link.pathname !== window.location.pathname) {
				return;
			}

			var target = document.getElementById(decodeURIComponent(link.hash.slice(1)));
			var close = link.closest('.wp-block-navigation__responsive-container').querySelector('.wp-block-navigation__responsive-container-close');

			if (!target || !close) {
				return;
			}

			event.preventDefault();
			close.click();

			window.requestAnimationFrame(function () {
				target.scrollIntoView();
				window.history.pushState(null, '', link.hash);
			});
		});
	}

	backToTop();
	headerScrollState();
	revealOnScroll();
	closeMenuOnAnchor();
}());
