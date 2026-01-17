
export interface FPLEvent {
    id: number;
    name: string;
    deadline_time: string;
    average_entry_score: number;
    finished: boolean;
    data_checked: boolean;
    highest_scoring_entry: number | null;
    deadline_time_epoch: number;
    deadline_time_game_offset: number;
    highest_score: number | null;
    is_previous: boolean;
    is_current: boolean;
    is_next: boolean;
    cup_leagues_created: boolean;
    h2h_ko_matches_created: boolean;
    can_enter: boolean;
    can_leave: boolean;
}

export interface FPLBootstrapStatic {
    events: FPLEvent[];
    // ... other fields we don't need right now
}

export async function getFPLData(): Promise<FPLBootstrapStatic> {
    const res = await fetch("https://fantasy.premierleague.com/api/bootstrap-static/", {
        next: { revalidate: 3600 }, // Cache for 1 hour
    });

    if (!res.ok) {
        throw new Error("Failed to fetch FPL data");
    }

    return res.json();
}

export async function getCurrentAndNextGameweek() {
    const data = await getFPLData();
    const current = data.events.find((e) => e.is_current);
    const next = data.events.find((e) => e.is_next);

    // fallback: if season finished or no next, maybe use last
    return { current, next, all: data.events };
}
