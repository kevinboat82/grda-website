import React from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import ChristmasSnowfall from '../components/ChristmasSnowfall';
import ChristmasJingleButton from '../components/ChristmasJingleButton';
import { isPinkOctober } from '../utils/pinkOctober';
import { isChristmas } from '../utils/christmas';
import '../components/PinkOctober.css';
import '../components/Christmas.css';

const MainLayout = () => {
    const seasonalClass = [
        isPinkOctober() ? 'pink-october' : null,
        isChristmas() ? 'christmas' : null,
    ]
        .filter(Boolean)
        .join(' ') || undefined;

    return (
        <div
            className={seasonalClass}
            style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}
        >
            {isChristmas() && <ChristmasSnowfall />}
            <Navbar />
            <main style={{ flex: 1, paddingTop: '80px' }}>
                <Outlet />
            </main>
            <Footer />
            {isChristmas() && <ChristmasJingleButton />}
        </div>
    );
};

export default MainLayout;
