import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { animate, stagger } from "framer-motion/dom";
gsap.registerPlugin(ScrollTrigger);
window.director = { gsap, ScrollTrigger, animate, stagger };
