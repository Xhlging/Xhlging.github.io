/**
 * Xhlging Personal Website - Main JavaScript
 * Terminal Aesthetic Interactive Features
 */

(function() {
    'use strict';

    /**
     * Initialize all interactive features
     */
    function init() {
        initSmoothScroll();
        initProjectCards();
        initLinkItems();
        console.log('[Xhlging] Website initialized');
    }

    /**
     * Add smooth scroll behavior for anchor links
     */
    function initSmoothScroll() {
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', function(e) {
                e.preventDefault();
                const targetId = this.getAttribute('href');
                if (targetId === '#') return;
                
                const targetElement = document.querySelector(targetId);
                if (targetElement) {
                    targetElement.scrollIntoView({
                        behavior: 'smooth'
                    });
                }
            });
        });
    }

    /**
     * Add hover effects to project cards
     */
    function initProjectCards() {
        const projectCards = document.querySelectorAll('.project-card');
        
        projectCards.forEach(card => {
            card.addEventListener('mouseenter', function() {
                this.style.transform = 'translateY(-2px)';
            });
            
            card.addEventListener('mouseleave', function() {
                this.style.transform = 'translateY(0)';
            });
        });
    }

    /**
     * Add subtle animations to link items
     */
    function initLinkItems() {
        const linkItems = document.querySelectorAll('.link-item__link');
        
        linkItems.forEach(link => {
            link.addEventListener('mouseenter', function() {
                this.style.transition = 'color 0.2s ease';
            });
        });
    }

    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
