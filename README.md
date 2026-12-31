<a href="https://avioweave.github.io/"><img src="https://avioweave.github.io/brand/avioweave-icon-rounded.svg" width="32" height="32" alt="AvioWeave" align="left"></a>

# AvioWeave Emergency Services

<img src="icon.svg" width="72" height="72" alt="icon" align="right">


Police, fire and EMS vehicles, their stations/facilities, and the dispatch chatter that goes with them,
for the county sim's roads. Part of the [AvioWeave](https://github.com/avioweave) family. All AvioWeave
libraries: https://github.com/avioweave and https://avioweave.github.io/

**[Live demo](https://avioweave.github.io/emergency-services/)** — a tiller (tractor-drawn aerial) fire
truck with a tillerman-operated rear axle that steers independently from the front driver, a marked
police cruiser/SUV with a light bar, and a Type III ambulance. `npm test` runs the real test suite
(`node --test test/*.test.mjs`).

## Status

The vehicle fleet (first bullet list below) is built: `src/` has procedural three.js generators for the
tiller fire truck, police cruiser/SUV and Type III ambulance, with a working demo and tests. Facilities
(stations, jail, hospital, E911 dispatch center) and the audio/dispatch module are still vision-only —
see "Vision" below for what's planned there.

## Migrated to `@avioweave/rigging`

The tiller truck's fifth-wheel yaw hinge and its two independent steering groups (tractor front axle /
trailer rear axle) now run on [`@avioweave/rigging`](https://github.com/avioweave/rigging)'s
`HingeJoint` and `AxleGroupRegistry` primitives instead of this repo's own bespoke
`fifthWheel.rotation.y = angle` + two hand-wired axle variables — see `src/firetruck.js`. The repo's
own isolation test (`test/vehicles.test.mjs`, the one proving the front driver's steering input can
never move the tillerman's rear axle and vice versa) was re-run against the migrated version with no
changes to the test itself: all 14 tests still pass, identical to the pre-migration baseline.

**See the family together:** [AvioWeave Sim](https://github.com/avioweave/sim) drives and flies a real
county (Warren County, Virginia); this repo supplies the emergency-services vehicles, buildings and
dispatch audio that live alongside its road network and [avioweave/automobiles](https://github.com/avioweave/automobiles)'s
civilian traffic.

## Lewis's wishlist (quoted verbatim, Dec 2026)

> Then we can add emergency services - police/fire/ambulance, along with different vehicle types for each
> one that relies on vehicles. So we need police station, prison/jail/supermax, fire stations, hospitals,
> emergency codes/sounds, LEO chatter, e911 chatter/calls, etc. When i went into the sheriffs citizen
> academy, the 911 room was fairly dark with many screens at each desk, and they all had a pole of lights
> above each desk (red, yellow green) that helped indicate what was going on. we want all types of fire
> engine trucks and vehicles (structure/brush) so some have big ladders on top where others are just
> hoses, some have a driver in the back to drive the tail end for short corners.

## Vision

This repo is the emergency-services vehicle/facility/dispatch piece, split out as its own repo because it
is a genuinely distinct domain from civilian road traffic ([avioweave/automobiles](https://github.com/avioweave/automobiles))
and from aviation chatter ([avioweave/radio-chatter](https://github.com/avioweave/radio-chatter)) — see
"Resolved questions" below for why.

### Vehicles

- **Police**: marked patrol cars/SUVs, unmarked units, K-9 units (vehicle side only — the dog itself is
  [avioweave/pets](https://github.com/avioweave/pets)'s K-9 scope), prisoner transport vans.
- **Fire — structure**: pumper/engine (pump + hose, the first-due workhorse), ladder/aerial truck (the
  tall ladder on top, no onboard pump), quint (pump + ladder combined on one chassis).
- **Fire — tiller / tractor-drawn aerial**: Lewis's "driver in the back" detail is a real, well-documented
  fire-apparatus category, not something invented loosely — a **tiller truck** (tractor-drawn aerial, TDA)
  is a long aerial ladder truck built as a tractor pulling a semi-trailer-style rear section, with a second
  firefighter (the **tillerman**) riding in an open or enclosed rear cab who steers the rear axle
  independently from the front driver. This lets the whole rig make tight turns onto narrow streets that a
  single straight rigid-frame ladder truck of the same length couldn't make. Common in dense urban
  departments (e.g. FDNY, Seattle, San Francisco); cite it correctly as a tillerman-operated rear steering
  axle, not a generic "second driver."
- **Fire — brush/wildland**: smaller, higher-clearance trucks (brush trucks, Type 3/4/6 wildland engines)
  for off-road/grass fires, distinct from the on-road structure fleet above.
- **Ambulance / EMS**: Type I (truck chassis box), Type II (van), Type III (cutaway van box) — the three
  standard US ambulance chassis types, each with different interior/equipment tradeoffs.

### Facilities

- **Police station** — patrol bays, booking.
- **Prison / jail / supermax** — Lewis's own three-tier naming (county jail vs. state prison vs.
  supermax are different real security tiers; model distinctly, don't collapse into one building type).
- **Fire station(s)** — bay doors must be sized per apparatus: a tiller truck's tractor+trailer length
  needs a longer/taller bay (and ideally a straight-through "drive-through" bay so it never has to back
  the trailer section in) than a standard pumper or brush truck bay. Model bay dimensions per vehicle
  class, not one generic bay size.
- **Hospital** — ambulance bay / ER entrance as the sim-relevant piece; full hospital interior is a much
  larger open question, scoped minimally for now.
- **E911 dispatch center** — grounded directly in Lewis's own first-hand citizen-academy observation,
  quoted above: the room is kept **dark**, each dispatcher desk has **multiple screens**, and above each
  desk is a **vertical light pole that cycles red/yellow/green** as a call-status indicator. This is his
  real observed detail, not an embellishment — model the light-pole states as a literal three-color
  status cue (e.g. red = active/urgent call, yellow = call in progress/holding, green = clear/available),
  and confirm with Lewis the exact state-to-color mapping his department used before treating it as fact
  rather than a reasonable placeholder.

### Audio / dispatch module

Covers: emergency codes and sounds (sirens, air horns, radio codes), LEO (law-enforcement officer) radio
chatter, and E911 call/dispatch chatter.

## Resolved: where does the audio module live?

Checked both existing audio repos' actual READMEs before deciding, rather than assuming either way:

- **[avioweave/sounds](https://github.com/avioweave/sounds)** is a general sound-effects *library*,
  "organized by vehicle/system," already covering engine/warning/cabin/EMS-helicopter sounds with a
  running-intake catalog model. Raw tones — siren wail/yelp/hi-lo, air horn blasts, dispatch alert tones —
  fit its existing model well, the same way it already catalogs EMS rotor/medical-equipment sounds. **Decision:
  route raw siren/air-horn/alert-tone sound effects to `avioweave/sounds`**, generating any that are hard
  to record/license via **[avioweave/sound-forge](https://github.com/avioweave/sound-forge)** (its stated
  purpose: synthesize sounds for Sounds' catalog when a real recording isn't practical).
- **[avioweave/radio-chatter](https://github.com/avioweave/radio-chatter)** is explicitly, by its own
  README, scoped to "believable radio traffic for a non-towered airport" — self-announcing on CTAF per FAA
  AIM 4-1-9, unicom, AWOS, approach control. Its entire scripting model (call-sign + position + runway +
  intent phrasing, CTAF self-announce conventions) is aviation-specific and doesn't generalize to LEO
  10-codes or an E911 call-taking/dispatch flow. **Decision: LEO radio chatter and E911 call/dispatch
  chatter stay in this repo** as their own scripted-dialogue/procedure engine (10-codes, call-taking
  scripts, dispatch-to-unit chatter), not an extension of radio-chatter. This repo will *consume* raw tones
  from `sounds`/`sound-forge` the same way radio-chatter consumes Kokoro voices, but owns its own
  domain-specific chatter-generation logic — mirroring how `automobiles` was split out from `hangar`
  rather than folded into it.

## Resolved: does "motor vehicles" still need its own repo?

Lewis separately asked for "a repository for motor vehicles" just before this wishlist.
[avioweave/automobiles](https://github.com/avioweave/automobiles) already exists this session, scoped
explicitly to "cars and trucks for the county sim's roads" — i.e. generic civilian vehicles. Between that
repo and this one's police/fire/EMS fleet, every vehicle class in Lewis's wishlist now has a home:

- Civilian cars/trucks/SUVs/pickups/work trucks → `automobiles`
- Police cars/SUVs/unmarked/prisoner transport → here
- Fire structure engines, ladder/aerial trucks, tiller/TDA, brush/wildland trucks → here
- Ambulances (Type I/II/III) → here

**No additional generic "motor vehicles" repo is needed** — his "motor vehicles" ask is fully covered by
`automobiles` (civilian) + this repo (emergency fleet) together, assuming no other motorized category
(e.g. motorcycles, buses, construction/utility vehicles) turns up that doesn't fit either repo's stated
scope. Flagging explicitly here so Lewis can correct this if he meant something broader by "motor
vehicles."

## Not in scope here

- Civilian cars/trucks — [avioweave/automobiles](https://github.com/avioweave/automobiles)
- Aircraft — [avioweave/hangar](https://github.com/avioweave/hangar)
- Rail rolling stock — [avioweave/railroad](https://github.com/avioweave/railroad)
- Non-towered airport radio traffic — [avioweave/radio-chatter](https://github.com/avioweave/radio-chatter)
- Raw sound-effect assets/synthesis — [avioweave/sounds](https://github.com/avioweave/sounds) /
  [avioweave/sound-forge](https://github.com/avioweave/sound-forge)
- K-9 the animal (vs. the transport vehicle) — [avioweave/pets](https://github.com/avioweave/pets)

## Open questions

- Exact light-pole red/yellow/green state mapping at an E911 desk (placeholder above, needs Lewis's
  confirmation against what he actually saw).
- How deep hospital interior modeling should go beyond the ambulance bay/ER entrance.
- Whether motorcycles, buses, or construction/utility vehicles belong in `automobiles`, here, or a third
  repo — not raised in Lewis's wishlist, flagged here only because "motor vehicles" was a broad ask.

## License

MIT — see [LICENSE](LICENSE).
