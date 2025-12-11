import React from 'react';

export const UI = ({ time, speed, setSpeed, paused, setPaused }) => {
    // Approximate date from Day 0 (Let's assume Epoch is Jan 1 2025)
    const epoch = new Date('2025-01-01').getTime();
    const currentDate = new Date(epoch + time * 24 * 60 * 60 * 1000);

    return (
        <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            padding: '20px',
            pointerEvents: 'none',
            color: 'white',
            fontFamily: 'monospace'
        }}>
            <h1>3I/ATLAS Tracker</h1>
            <div style={{ fontSize: '1.2em', marginBottom: '10px' }}>
                Date: {currentDate.toISOString().split('T')[0]}
            </div>

            <div style={{ pointerEvents: 'auto', display: 'flex', gap: '10px', alignItems: 'center' }}>
                <button onClick={() => setPaused(!paused)} style={btnStyle}>
                    {paused ? 'RESUME' : 'PAUSE'}
                </button>
                <div>
                    Speed: {speed.toFixed(1)} days/s
                    <input
                        type="range"
                        min="-10"
                        max="10"
                        step="0.1"
                        value={speed}
                        onChange={(e) => setSpeed(parseFloat(e.target.value))}
                        style={{ marginLeft: '10px' }}
                    />
                </div>
            </div>

            <div style={{ marginTop: '20px', fontSize: '0.9em', color: '#aaaaaa' }}>
                <div>Distance from Sun: N/A AU</div>
                <div>Velocity: N/A km/s</div>
                <br />
                <div>Use Mouse to Orbit/Zoom</div>
            </div>
        </div>
    );
};

const btnStyle = {
    background: 'rgba(255, 255, 255, 0.2)',
    border: '1px solid white',
    color: 'white',
    padding: '5px 10px',
    cursor: 'pointer',
    fontFamily: 'inherit'
};
