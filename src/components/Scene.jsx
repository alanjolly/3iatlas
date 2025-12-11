import React, { useState, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Stars, PerspectiveCamera } from '@react-three/drei';
import { SolarSystem } from './SolarSystem';
import { Comet } from './Comet';
import { UI } from './UI';

export const Scene = () => {
    // Time in days from Epoch
    const [time, setTime] = useState(0);
    const [speed, setSpeed] = useState(1); // Days per tick
    const [paused, setPaused] = useState(false);

    useEffect(() => {
        let animationFrame;
        const loop = () => {
            if (!paused) {
                setTime(t => t + speed * 0.1);
            }
            animationFrame = requestAnimationFrame(loop);
        };
        loop();
        return () => cancelAnimationFrame(animationFrame);
    }, [speed, paused]);

    return (
        <>
            <Canvas style={{ background: 'black' }}>
                <PerspectiveCamera makeDefault position={[0, 20, 40]} />
                <OrbitControls minDistance={5} maxDistance={200} />
                <ambientLight intensity={0.1} />
                <Stars radius={300} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />

                <SolarSystem time={time} />
                <Comet time={time} />

                {/* Simple grid for reference */}
                <gridHelper args={[100, 50, 0x333333, 0x111111]} />
            </Canvas>
            <UI time={time} setSpeed={setSpeed} speed={speed} paused={paused} setPaused={setPaused} />
        </>
    );
};
