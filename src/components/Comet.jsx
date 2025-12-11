import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { THREE_I_ATLAS_DATA, getPositionAtTime } from '../utils/orbit';

export const Comet = ({ time }) => {
    const meshRef = useRef();

    useFrame(() => {
        const pos = getPositionAtTime(THREE_I_ATLAS_DATA.orbit, time);
        if (meshRef.current) {
            meshRef.current.position.copy(pos);
            // Optional: Face velocity vector or sun
            meshRef.current.lookAt(0, 0, 0); // Look at sun
        }
    });

    // Calculate trajectory trail
    // Hyperbolic, so we simulate a range of time around closest approach (t=0 approx)
    // Let's verify time 0 is perihelion in our logic (yes if ma0=0)
    const trailPoints = useMemo(() => {
        const points = [];
        // Render from -3 years to +3 years
        const start = -3 * 365;
        const end = 3 * 365;
        const steps = 200;

        for (let i = 0; i <= steps; i++) {
            const t = start + (i / steps) * (end - start);
            points.push(getPositionAtTime(THREE_I_ATLAS_DATA.orbit, t));
        }
        return new THREE.BufferGeometry().setFromPoints(points);
    }, []);

    return (
        <group>
            <mesh ref={meshRef}>
                <coneGeometry args={[0.05, 0.2, 8]} rotation={[Math.PI / 2, 0, 0]} />
                <meshStandardMaterial color="#00FFFF" emissive="#008888" />
                <Html distanceFactor={10}>
                    <div style={{ color: '#00FFFF', fontSize: '14px', fontWeight: 'bold' }}>
                        {THREE_I_ATLAS_DATA.name}
                    </div>
                </Html>
            </mesh>

            {/* Trajectory */}
            <line geometry={trailPoints}>
                <lineBasicMaterial color="#00FFFF" opacity={0.6} transparent />
            </line>
        </group>
    );
};
