import * as THREE from 'three';

// Constants
const G = 6.67430e-11;
const M_sun = 1.989e30;
const AU = 1.496e11; // meters

// We will work in AU and some time unit, but to keep it simple let's output position in AU.
// 1 Unit in Three.js = 1 AU.

/*
 * Solve Kepler's Equation for Eccentric Anomaly E (0 <= e < 1)
 * M = E - e sin E
 */
function solveEllipticalKepler(M, e, tol = 1e-6) {
    let E = M;
    if (e > 0.8) E = Math.PI;

    let dE = 1;
    let iter = 0;
    while (Math.abs(dE) > tol && iter < 100) {
        dE = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
        E -= dE;
        iter++;
    }
    return E;
}

/*
 * Solve Kepler's Equation for Hyperbolic Anomaly H (e > 1)
 * M = e sinh H - H
 */
function solveHyperbolicKepler(M, e, tol = 1e-6) {
    let H = M;
    if (e < 1.6) {
        if (Math.abs(M) < 0.05) H = M / (e - 1); // Small M approximation
        // else initial guess could be better
    }

    let dH = 1;
    let iter = 0;
    while (Math.abs(dH) > tol && iter < 100) {
        // f(H) = e sinh H - H - M
        // f'(H) = e cosh H - 1
        const sinhH = Math.sinh(H);
        const coshH = Math.cosh(H);
        dH = (e * sinhH - H - M) / (e * coshH - 1);
        H -= dH;
        iter++;
    }
    return H;
}

/*
 * Calculate position and velocity from orbital elements
 * a: Semi-major axis (AU). For parabola/hyperbola, utilize q (perihelion distance) instead if needed, or stick to 'a' logic (a < 0 for hyperbola per convention, or just geometry).
 *    Convention: For Hyperbola, a > 0 in some contexts, but theoretically a < 0.
 *    Let's use the convention:
 *    Elliptical: a > 0
 *    Hyperbolic: a < 0, but usually we define 'a' by distance from center to vertex.
 *    Let's use q (perihelion) and e (eccentricity) for everything to be safer, or just handle 'a' carefully.
 *    Rel: q = a(1-e) for ellipse (since e<1, a>0) -> a = q/(1-e)
 *    Rel: q = a(1-e) for hyperbola? No, q = a(e-1) usually where a is positive semi-major axis.
 *    Standard formulas often use a < 0 for hyperbola.
 *    Let's pass { a, e, i, om (LAN), w (arg peri), ma0 (mean anomaly at epoch), epoch }
 * 
 * t: current time (days relative to epoch)
 */
export function getPositionAtTime(elements, timeOffsetDays) {
    const { a, e, i_deg, om_deg, w_deg, ma0_deg } = elements;

    // Convert deg to rad
    const i = i_deg * Math.PI / 180;
    const om = om_deg * Math.PI / 180;
    const w = w_deg * Math.PI / 180;
    const ma0 = ma0_deg * Math.PI / 180;

    // Mean motion n (rad/day)
    // For Sun (mass M), n = sqrt(GM / |a|^3)
    // GM in AU^3 / day^2.
    // Gaussian gravitational constant k = 0.01720209895
    // Mu = k^2 = 0.00029591220828559
    const k = 0.01720209895;
    const mu = k * k; // AU^3 / d^2

    const absA = Math.abs(a);
    const n = Math.sqrt(mu / (absA * absA * absA));

    // Mean Anomaly at time t
    const M = ma0 + n * timeOffsetDays;

    let x, y, z, r;

    if (e < 1.0) {
        // Ellipse
        const E = solveEllipticalKepler(M, e);
        // Helipcentric coordinates in orbital plane
        const P = a * (Math.cos(E) - e);
        const Q = a * Math.sqrt(1 - e * e) * Math.sin(E);

        // Rotate to ecliptic
        // We can do standard 3D rotation, or just use the orbital plane calculation variables
        // x' = P, y' = Q, z' = 0
        x = P;
        y = Q;
        z = 0;

    } else {
        // Hyperbola
        // For hyperbola with a < 0 definition (standard celestial mechanics):
        // n = sqrt(mu / (-a)^3)
        // M = e sinh H - H
        // r = a (1 - e cosh H)
        // x = a (cosh H - e)
        // y = -a sqrt(e^2 - 1) sinh H

        const H = solveHyperbolicKepler(M, e);

        // Note: a should be negative calculated from q?
        // If input 'a' is positive (geometry) but we treat as semi-major axis of hyperbola...
        // Let's assume input 'a' is the geometric semi-major axis (always positive in our config list)
        // But formulas need the signed a.
        // For hyperbola: a = q / (1 - e). Since e > 1, a is negative.
        // Let's just use the 'a' passed in.

        x = a * (e - Math.cosh(H)); // Standard formula flipping signs?
        // Let's stick to: r = a(1 - e cosh H). if a < 0 and e > 1, r > 0 (checked).
        // X_perifocal = a (cosh H - e)
        // Y_perifocal = a sqrt(e^2 - 1) sinh H

        // If 'a' passed is positive (input config):
        const standardA = -a; // Flip it if we store positive 'a' for hyperbola

        // Check our input convention. Let's decide: 'a' in input is always POSITIVE geometric length.
        // So for calculation:
        const calcA = (e > 1) ? -a : a;

        // Re-calc mean motion with correct A
        // n is already calculated with absA so it's fine.

        if (e > 1) {
            // Hyperbola
            // M = e sinh H - H
            const H_sol = solveHyperbolicKepler(M, e);
            x = calcA * (Math.cosh(H_sol) - e);
            y = calcA * Math.sqrt(e * e - 1) * Math.sinh(H_sol);
            z = 0;
        }
    }

    // Now rotate [x, y, 0] by w, i, om
    // 1. Rotate by argument of periapsis w around Z
    const x1 = x * Math.cos(w) - y * Math.sin(w);
    const y1 = x * Math.sin(w) + y * Math.cos(w);
    const z1 = z; // 0

    // 2. Rotate by inclination i around X
    const x2 = x1;
    const y2 = y1 * Math.cos(i) - z1 * Math.sin(i);
    const z2 = y1 * Math.sin(i) + z1 * Math.cos(i);

    // 3. Rotate by longitude of ascending node om around Z
    const x3 = x2 * Math.cos(om) - y2 * Math.sin(om);
    const y3 = x2 * Math.sin(om) + y2 * Math.cos(om);
    const z3 = z2;

    return new THREE.Vector3(x3, z3, -y3); // Swap Y/Z for Three.js (Y is up)
}

// Data for Signal objects
export const SOLAR_SYSTEM_DATA = [
    { name: "Mercury", color: "#A5A5A5", size: 0.05, orbit: { a: 0.387, e: 0.2056, i_deg: 7.00, om_deg: 48.33, w_deg: 29.12, ma0_deg: 174.79 } },
    { name: "Venus", color: "#E3BB76", size: 0.12, orbit: { a: 0.723, e: 0.0068, i_deg: 3.39, om_deg: 76.68, w_deg: 54.85, ma0_deg: 50.11 } },
    { name: "Earth", color: "#2233FF", size: 0.13, orbit: { a: 1.000, e: 0.0167, i_deg: 0.00, om_deg: -11.26, w_deg: 102.94, ma0_deg: 357.51 } },
    { name: "Mars", color: "#FF5533", size: 0.07, orbit: { a: 1.524, e: 0.0934, i_deg: 1.85, om_deg: 49.58, w_deg: 286.5, ma0_deg: 19.41 } },
    { name: "Jupiter", color: "#D9A066", size: 1.4, orbit: { a: 5.203, e: 0.0484, i_deg: 1.30, om_deg: 100.56, w_deg: 273.87, ma0_deg: 20.02 } },
    { name: "Saturn", color: "#E3C88D", size: 1.1, orbit: { a: 9.537, e: 0.0541, i_deg: 2.48, om_deg: 113.72, w_deg: 339.39, ma0_deg: 317.02 } },
    { name: "Uranus", color: "#93B8BE", size: 0.5, orbit: { a: 19.191, e: 0.0472, i_deg: 0.77, om_deg: 74.00, w_deg: 96.66, ma0_deg: 142.59 } },
    { name: "Neptune", color: "#567CD8", size: 0.49, orbit: { a: 30.069, e: 0.0086, i_deg: 1.77, om_deg: 131.78, w_deg: 272.85, ma0_deg: 256.22 } }
];

// Hypothetical 3I/ATLAS elements
// q = 1.8 AU
// e = 1.05 (Hyperbolic)
// i = 60 deg
// a (geometric) = q / (e - 1) = 1.8 / 0.05 = 36 AU
export const THREE_I_ATLAS_DATA = {
    name: "3I/ATLAS",
    color: "#FFFFFF",
    size: 0.1, // Nucleus is small but just for viz
    orbit: {
        a: 36.0,
        e: 1.05,
        i_deg: 60,
        om_deg: 120,
        w_deg: 45,
        ma0_deg: 0 // Perihelion at epoch 0
    }
};
