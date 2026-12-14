import React, { useEffect, useRef, useState } from 'react';
import { Music2, VolumeX } from 'lucide-react';
import { createChristmasJingle } from '../utils/christmasJingle';
import './Christmas.css';

const ChristmasJingleButton = () => {
    const [playing, setPlaying] = useState(false);
    const [busy, setBusy] = useState(false);
    const engineRef = useRef(null);

    useEffect(() => {
        return () => {
            engineRef.current?.stop();
        };
    }, []);

    const toggle = async () => {
        if (busy) return;
        setBusy(true);
        try {
            if (!engineRef.current) {
                engineRef.current = createChristmasJingle();
            }
            if (playing) {
                engineRef.current.stop();
                setPlaying(false);
            } else {
                await engineRef.current.start();
                setPlaying(true);
            }
        } catch (error) {
            console.error('Christmas jingle failed:', error);
            alert('Unable to play the Christmas jingle in this browser.');
            setPlaying(false);
        } finally {
            setBusy(false);
        }
    };

    return (
        <button
            type="button"
            className={`christmas-jingle-btn ${playing ? 'is-playing' : ''}`}
            onClick={toggle}
            disabled={busy}
            aria-pressed={playing}
            aria-label={playing ? 'Stop Christmas jingle' : 'Play Christmas jingle'}
            title={playing ? 'Stop jingle' : 'Play Christmas jingle'}
        >
            <span className="christmas-jingle-glow" aria-hidden="true" />
            {playing ? <VolumeX size={20} /> : <Music2 size={20} />}
            <span className="christmas-jingle-label">
                {playing ? 'Mute jingle' : 'Play jingle'}
            </span>
        </button>
    );
};

export default ChristmasJingleButton;
