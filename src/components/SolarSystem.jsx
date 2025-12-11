import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { SOLAR_SYSTEM_DATA, getPositionAtTime } from '../utils/orbit';

const Planet = ({ planet, time }) => {
    const meshRef = useRef();

    useFrame(() => {
        const pos = getPositionAtTime(planet.orbit, time);
        if (meshRef.current) {
            meshRef.current.position.copy(pos);
        }
    });

    return (
        <group>
            <mesh ref={meshRef}>
                <sphereGeometry args={[planet.size * 0.5, 32, 32]} />
                <meshStandardMaterial color={planet.color} />
                {/* Label */}
                <Html distanceFactor={10}>
                    <div style={{ color: planet.color, fontSize: '12px', whiteSpace: 'nowrap' }}>
                        {planet.name}
                    </div>
                </Html>
            </mesh>
            {/* Orbit Line - Simplified circular approx for now, or trace points */}
            <OrbitPath planet={planet} />
        </group>
    );
};

const OrbitPath = ({ planet }) => {
    const points = [];
    // Generate 100 points for the full orbit
    // For planets, period T ~ a^1.5
    const period = Math.pow(planet.orbit.a, 1.5) * 365.25;

    for (let i = 0; i <= 100; i++) {
        const t = (i / 100) * period; // Full period
        // We want the trace relative to epoch 0, or just the shape.
        // The previous math calculates position at time t from Epoch.
        // So just iterating t from 0 to T gives the closed loop.
        points.push(getPositionAtTime(planet.orbit, t - (planet.orbit.ma0_deg / 360 * period))); // Rough shift to start at perihelion or just loop
        // Actually ma0 is mean anomaly at epoch.
        // M = ma0 + n*t.
        // To get full loop, M goes 0 to 2PI.
        // So we can just iterate M from 0 to 2PI and solve.
    }

    // Better way: helper to get points from M=0 to 2PI directly
    const pathPoints = [];
    const steps = 128;
    for (let i = 0; i <= steps; i++) {
        const M_deg = (i / steps) * 360;
        // Create a temporary "time" that results in this M
        // M = ma0 + n*t  -> t = (M - ma0)/n
        // But we can just create a version of getPosition that takes M directly?
        // No, let's just hack the orbit data to force specific M
        const tempOrbit = { ...planet.orbit, ma0_deg: M_deg };
        pathPoints.push(getPositionAtTime(tempOrbit, 0));
    }

    const lineGeometry = new THREE.BufferGeometry().setFromPoints(pathPoints);

    return (
        <line geometry={lineGeometry}>
            <lineBasicMaterial color={planet.color} opacity={0.3} transparent />
        </line>
    );
};

export const SolarSystem = ({ time }) => {
    return (
        <group>
            {/* Sun */}
            <mesh position={[0, 0, 0]}>
                <sphereGeometry args={[0.5, 32, 32]} />
                <meshBasicMaterial color="#FFD700" />
                <pointLight intensity={1.5} distance={100} decay={2} />
            </mesh>

            {SOLAR_SYSTEM_DATA.map((planet) => (
                <Planet key={planet.name} planet={planet} time={time} />
            ))}
        </group>
    );
};
