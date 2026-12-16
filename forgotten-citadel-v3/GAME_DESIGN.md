# The Forgotten Citadel: active design status

The Engineer's Legacy is one third-person exploration mission, with an optional first-person fallback. The approved free character/camera restoration preserves discovery time: players must find and bring back repair timber, then use the rope to cross the rooftops. Earlier 2-3 minute pacing allocations are historical; the revised duration needs playtesting. See [the restoration report](design/review/third-person/REPORT.md).

Implemented: harbor journal/About, find/carry/place stair repair, rooftop Skills, required climb/mantle/rope crossing, physical clock cipher with an equivalent journal interface, coordinated lifting doorway, enclosed project workshop, summit/Contact and independent Quick Portfolio with three projects.

The 2026-11-30 interaction pass gives prompts and E one live selection rule and freezes the gate during reading, Quick Portfolio and pause. Its passage opens only after the visible hinge finishes. See [validation and remaining scope](design/review/mission-interactions/REPORT.md).

The earlier [targeting and guidance pass](design/review/targeting-guidance/REPORT.md) introduced visible, unobstructed targets and progressive/requested hints. Its optional high route and 135-second allocation are superseded by the [required-rope revision](design/review/required-rope/REPORT.md): a wider physical gap replaces the lower walkway, and timber must be collected away from the stairs. Search hints wait 35/80 active seconds so the solution is not revealed immediately.

The [harbor reference-area pass](design/review/harbor-reference/REPORT.md) refines the entrance, notebook and staged repair panel and establishes shared scene/sky/water lighting. It preserves the required progression and high route, adds solid proxies for the large new pieces, and leaves a clear exit from the notebook. User art acceptance and broader environmental refinement remain open; the next implementation stage is the central mechanism/destination.

The [clock/workshop phase](design/review/clock-workshop/REPORT.md) delivers that destination: three rotating symbol drums and a crank trigger an eight-second reveal with gears, guided chains, bell, restrained dust and lifting stone. Reading/Q/pause freeze the same clock; reduced motion or Skip opening provides immediate safe clearance. An enclosed workshop holds original card-index, optical and ledger artifacts linked to the existing three project details. Inspecting these is optional; entering the workshop precedes the side stair to Contact. The arrival screen and nearby facade also received a larger visual revision after feedback that the earlier changes were too small.

The [older detailed design](design/ENGINEERS_LEGACY_LEVEL_DESIGN.md) remains a historical proposal. Neither its 3-5 minute allocation nor the subsequent 2-3 minute allocation establishes the current route's playtime.

See [architecture](ARCHITECTURE.md), [roadmap](ROADMAP.md), [baseline evidence](design/PHASE0_BASELINE.md) and [target state contract](design/MISSION_STATE_MACHINE.md).
