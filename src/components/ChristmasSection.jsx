import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import './Christmas.css';

const notes = [
    {
        title: 'Safe journeys home',
        text: 'Our teams keep the rails ready so families can travel with confidence this festive season.',
    },
    {
        title: 'Grateful partnerships',
        text: 'Thank you to staff, partners and communities who keep Ghana’s railway story moving forward.',
    },
    {
        title: 'A brighter year ahead',
        text: 'From every station to every corridor, we wish you warmth, rest and renewed hope for the new year.',
    },
];

const ChristmasSection = () => (
    <section className="christmas-section" aria-labelledby="christmas-heading">
        <div className="christmas-lights" aria-hidden="true">
            {Array.from({ length: 16 }, (_, i) => (
                <span
                    key={i}
                    className={`christmas-bulb christmas-bulb--${i % 3 === 0 ? 'gold' : i % 3 === 1 ? 'red' : 'green'}`}
                    style={{ animationDelay: `${(i % 6) * 0.35}s` }}
                />
            ))}
        </div>

        <div className="container christmas-inner">
            <div className="christmas-board animate-on-scroll fade-up">
                <figure className="christmas-board-media">
                    <img
                        src="/images/archives/arch-29.jpg"
                        alt="GRDA railway inspection along the Western Line"
                    />
                    <figcaption>Western Line · Season of connection</figcaption>
                </figure>

                <div className="christmas-board-copy">
                    <p className="christmas-kicker">Season&apos;s greetings from GRDA</p>
                    <h2 id="christmas-heading">Home for the holidays, on track together</h2>
                    <p>
                        This Christmas, the Ghana Railway Development Authority celebrates the people
                        who keep Ghana moving — our staff, partners, passengers and communities.
                        From every platform, we wish you a peaceful season and a prosperous new year.
                    </p>
                    <div className="christmas-actions">
                        <Link to="/contact" className="christmas-btn christmas-btn-primary">
                            Send festive wishes <ArrowRight size={16} />
                        </Link>
                        <Link to="/media" className="christmas-btn christmas-btn-secondary">
                            Latest from GRDA
                        </Link>
                    </div>
                </div>
            </div>

            <div className="christmas-notes" role="list">
                {notes.map((note, index) => (
                    <div
                        key={note.title}
                        className="christmas-note animate-on-scroll fade-up"
                        style={{ animationDelay: `${index * 0.08}s` }}
                        role="listitem"
                    >
                        <span className="christmas-note-index">{String(index + 1).padStart(2, '0')}</span>
                        <h3>{note.title}</h3>
                        <p>{note.text}</p>
                    </div>
                ))}
            </div>
        </div>
    </section>
);

export default ChristmasSection;
