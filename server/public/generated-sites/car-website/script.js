// Smooth scrolling for navigation links
document.querySelectorAll('nav a').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();

        const targetId = this.getAttribute('href').substring(1);
        const targetElement = document.getElementById(targetId);

        if (targetElement) {
            window.scrollTo({
                top: targetElement.offsetTop - document.querySelector('.main-header').offsetHeight,
                behavior: 'smooth'
            });
        }
    });
});

// Add a class to header on scroll for styling changes (optional)
window.addEventListener('scroll', function() {
    const header = document.querySelector('.main-header');
    if (window.scrollY > 50) {
        header.classList.add('scrolled');
    } else {
        header.classList.remove('scrolled');
    }
});

// Optional: Add intersection observer for more advanced animations on scroll
const fadeInElements = document.querySelectorAll('.car-card, .about-section p, .contact-form');

const observerOptions = {
    threshold: 0.1 // Trigger when 10% of the item is visible
};

const observer = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.opacity = 1; // Animation is already handled by CSS with delay
            entry.target.style.transform = 'translateY(0)';
            entry.target.classList.add('animated'); // Add a class to indicate it's animated
            observer.unobserve(entry.target); // Stop observing once animated
        }
    });
}, observerOptions);

fadeInElements.forEach(element => {
    // Initial state for animation
    if (element.classList.contains('car-card')) {
        element.style.opacity = 0;
        element.style.transform = 'translateY(20px)';
    } else if (element.classList.contains('about-section')) {
        element.querySelectorAll('p').forEach(p => {
            p.style.opacity = 0;
            p.style.transform = 'translateY(20px)';
        });
    } else if (element.classList.contains('contact-form')) {
        element.style.opacity = 0;
        element.style.transform = 'translateY(50px)';
    }

    observer.observe(element);
});

// Specific animation for about section paragraphs
const aboutParas = document.querySelectorAll('.about-section p');
const aboutObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('fadeInUp'); // Use the CSS animation class
            observer.unobserve(entry.target);
        }
    });
}, { threshold: 0.2 });

aboutParas.forEach(p => {
    p.style.animationDelay = `${p.dataset.delay || 0}s`; // Use data-delay if available
    aboutObserver.observe(p);
});

// The existing CSS animations with delay should handle the car cards and contact form without explicit JS manipulation here,
// but the IntersectionObserver will still trigger the 'animated' class if you wanted to add more JS-driven effects.

// For about section, I've added dataset.delay to paragraphs in HTML, but here's how to apply it if not in HTML:
aboutParas.forEach((p, index) => {
    p.style.animationDelay = `${index * 0.3}s`; // Stagger animation
    p.classList.add('fadeInUp'); // Apply the animation class
    // Remove initial opacity/transform set by JS if it conflicts with CSS animation
    p.style.opacity = '';
    p.style.transform = '';
});
