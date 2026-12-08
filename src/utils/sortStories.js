/** Newest first among equal pin status */
const storyTime = (story) => {
    const raw = story?.createdAt;
    if (!raw) return 0;
    if (typeof raw.toDate === 'function') return raw.toDate().getTime();
    if (typeof raw.seconds === 'number') return raw.seconds * 1000;
    const d = new Date(raw);
    return Number.isNaN(d.getTime()) ? 0 : d.getTime();
};

/** Pinned stories first, then by createdAt descending. Mutates a copy. */
export function sortStories(stories = []) {
    return [...stories].sort((a, b) => {
        const pinA = a.pinned ? 1 : 0;
        const pinB = b.pinned ? 1 : 0;
        if (pinA !== pinB) return pinB - pinA;
        return storyTime(b) - storyTime(a);
    });
}
