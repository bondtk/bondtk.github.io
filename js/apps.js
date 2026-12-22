import { gsap, calm } from './site.js';
if (!calm) gsap.from('.rows li', { opacity: 0, y: 40, duration: 1, stagger: .09, ease: 'power3.out', clearProps: 'all' });
