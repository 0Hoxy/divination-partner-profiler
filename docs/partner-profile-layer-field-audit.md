# Partner Profile Layer Field Audit

This document summarizes the current and expandable data layers used for spouse and recent-connection image generation.

The intended pipeline is:

```text
birth input
  -> normalized time/place context
  -> layered source calculations
  -> derived relationship signals
  -> heuristic statistical indices
  -> detailed physiognomy montage profile
  -> photo prompt
  -> generated image
```

Important framing: saju, myeongri, zi wei dou shu, western astrology, and physiognomy are treated here as symbolic/cultural interpretation systems for fictional image generation. They are not scientific prediction, real-person identification, diagnosis, or guaranteed future-person description.

## 1. Current Repository Flow

The partner/person image flow is launched by:

```powershell
powershell -ExecutionPolicy Bypass -File .\tools\New-PartnerImages.ps1 `
  -Name "NAME" `
  -Gender "female" `
  -BirthDate "YYYY-MM-DD" `
  -BirthTime "HH:mm" `
  -Calendar "solar" `
  -BirthPlace "PLACE"
```

The core calculation script is:

```text
tools/Build-PartnerProfiles.mjs
```

It writes:

```text
result/<name>.<yyyymmdd>.<hhmm>/
  summary.md
  json/
    input.json
    natal-chart.json
    partner-profile.json
    visual-identity-contract.json
    spouse-profile-expanded.json
    recent-connection-profile-expanded.json
    manifest.json
  prompts/
    spouse-photo-prompt.md
    spouse-photo-candidates/
    recent-connection-photo-prompt.md
    recent-connection-photo-candidates/
  images/
    spouse/image.png
    recent-connection/image.png
  reports/
    partner-reading.md
    partner-reading.html
    partner-reading.pdf
```

After final images are generated externally, finalize the folder with:

```text
node tools/Finalize-PartnerResult.mjs \
  --result-dir ".\result\NAME.DATE.TIME" \
  --spouse-image "<path-to-spouse-image>" \
  --recent-image "<path-to-recent-connection-image>"
```

This writes the images to:

```text
images/spouse/image.png
images/recent-connection/image.png
```

and regenerates:

```text
reports/partner-reading.md
reports/partner-reading.html
reports/partner-reading.pdf
```

## 2. Input, Time, and Place Layer

### Current Inputs

The current partner workflow accepts:

- `name`
- `gender`
- `birth_date`
- `birth_time`
- `calendar`
- `birth_place`
- `as_of_date`
- `output_dir`

### Current Normalization

The script currently:

- Parses date and time.
- Treats unknown birth time as `12:00` placeholder.
- Resolves a small set of birthplaces to latitude, longitude, country, and timezone.
- Computes a true solar clock adjustment.
- Computes international age as of `as_of_date`.
- Infers native cultural context from birth place/name context.

### Current Place Coverage

Hard-coded place recognition currently includes:

- Jeonju
- Seoul
- Gangnam
- Gwangju
- Busan
- Sapporo
- fallback Korean context

### Expandable Fields

This layer can be expanded with:

- Wider city database or geocoding.
- Province/country-level fallback rules.
- Birthplace confidence score.
- Civil time vs true solar time sensitivity.
- Timezone/DST validation.
- Unknown-time sensitivity profile.
- Hour-boundary risk detection.

### Useful For Image/Physiognomy

This layer should not directly define facial features, but it can define:

- Cultural styling baseline.
- Nationality/ethnocultural visual context.
- Age range.
- Uncertainty flags.
- Whether the chart is time-sensitive.

## 3. Saju / Myeongri / Manse Layer

Library:

```text
lunar-javascript 1.7.7
```

### Current Fields Extracted

The script currently extracts:

- Solar date/time.
- Lunar date.
- Four pillars:
  - year pillar
  - month pillar
  - day pillar
  - time pillar
- For each pillar:
  - ganzhi
  - heavenly stem
  - earthly branch
  - hidden stems
  - ten-god for visible stem
  - ten-god for hidden stems
  - wuxing
- Day master:
  - day stem
  - day-master element
  - day branch
- Spouse palace branch:
  - currently mapped to day branch
- Luck:
  - direction
  - start solar date
  - start years/months/days
  - 10 da-yun periods
- Current context:
  - current year pillar
  - current month pillar
  - current day pillar
  - current da-yun

### Current Derived Saju Signals

The current script derives:

- Five-element profile from pillars.
- Controlled element of day master.
- Controlling element of day master.
- Spouse star element.
- Officer element.
- Spouse element score.
- Palace element.
- Peach-blossom branch.
- Peach-blossom activation.
- Da-yun clash with spouse palace.
- Current year clash with spouse palace.

### Current Element Score Formula

Current formula:

- visible heavenly stem: `+1.2`
- visible earthly branch: `+0.7`
- hidden stems:
  - first hidden stem: `+0.7`
  - later hidden stems: `+0.35`
- month/season element multiplier: `x1.35`
- normalize to total `100`

This is a simple heuristic, not a full strength calculation.

### Extractable but Not Yet Used

`lunar-javascript` exposes additional EightChar methods that can be used:

- `getYearNaYin`
- `getMonthNaYin`
- `getDayNaYin`
- `getTimeNaYin`
- `getYearDiShi`
- `getMonthDiShi`
- `getDayDiShi`
- `getTimeDiShi`
- `getYearXun`
- `getMonthXun`
- `getDayXun`
- `getTimeXun`
- `getYearXunKong`
- `getMonthXunKong`
- `getDayXunKong`
- `getTimeXunKong`
- `getTaiYuan`
- `getTaiYuanNaYin`
- `getTaiXi`
- `getTaiXiNaYin`
- `getMingGong`
- `getMingGongNaYin`
- `getShenGong`
- `getShenGongNaYin`

Da-yun objects can further expose:

- start/end year
- start/end age
- gan-zhi
- xun
- xun-kong
- liu-nian list
- xiao-yun list

Liu-nian objects can expose:

- year
- age
- gan-zhi
- xun
- xun-kong
- liu-yue list

### Expandable Saju Fields

Recommended expansion:

- Full pillar detail object:
  - stem
  - branch
  - element
  - yin/yang
  - hidden stems with weights
  - ten-god
  - na-yin
  - di-shi
  - xun
  - xun-kong
- Full ten-god distribution.
- Full five-element strength calculation.
- Seasonal strength by month command.
- Day-master strength category.
- Useful/unfavorable element heuristic.
- Spouse star strength.
- Spouse palace condition.
- Branch relationships:
  - clash
  - combine
  - harm
  - punishment
  - break
  - three harmony
  - six harmony
- Symbolic stars:
  - peach blossom
  - red charm
  - traveling horse
  - flower canopy
  - nobleman
  - solitary/isolating markers
- Current da-yun, year, month, day relationship activation.
- True solar time comparison.

### Useful For Physiognomy

Potential mapping targets:

- Day master: base material, facial line quality, default temperament.
- Month branch/season: face warmth, complexion, body/face fullness.
- Spouse palace branch: jaw, lower face, stability, partner archetype.
- Spouse star element: partner visual material.
- Ten-god distribution: expression, social posture, refinement, control, spontaneity.
- Hidden stems: subtle face details, asymmetry, hidden softness/sharpness.
- Peach blossom/red charm: eye contact, lips, skin glow, gaze visibility.
- Clash/punishment/harm: asymmetry, tension, sharper line, restless expression.
- Combination/harmony: smooth contour, softness, approachable expression.
- Metal/water emphasis: coolness, refinement, clean line, depth.
- Fire/wood emphasis: visibility, warmth, upward motion, expressive gaze.
- Earth emphasis: lower-face stability, broadness, calm heaviness.

## 4. Zi Wei Dou Shu Layer

Library:

```text
iztro 2.5.8
```

### Current Fields Extracted

Current script extracts:

- Solar date.
- Lunar date.
- Time branch label.
- Sign.
- Zodiac.
- Five-elements class.
- Spouse palace only:
  - palace name
  - earthly branch
  - heavenly stem
  - major stars
  - minor stars
  - adjective stars

### Extractable but Not Yet Used

The `astrolabe` object exposes:

- gender
- solar date
- lunar date
- chinese date
- raw lunar/chinese date objects
- time
- time range
- sign
- zodiac
- soul palace earthly branch
- body palace earthly branch
- soul star
- body star
- five-elements class
- all 12 palaces

Each palace exposes:

- index
- name
- is body palace
- is original palace
- heavenly stem
- earthly branch
- major stars
- minor stars
- adjective stars
- changsheng12
- boshi12
- jiangqian12
- suiqian12
- decadal range
- ages

Each star exposes:

- name
- type
- scope
- brightness
- mutagen
- containing palace
- opposite palace
- surrounded palaces

Functional helpers expose:

- whether a palace has specific stars
- whether a palace has specific mutagens
- whether stars fly to another palace
- self-mutagen checks
- surrounded palaces:
  - target
  - opposite
  - wealth
  - career

Horoscope objects can expose:

- decadal
- age
- yearly
- monthly
- daily
- hourly
- yearly decorative stars
- horoscope stars
- horoscope mutagens
- palace by scope
- surround palaces by scope

### Expandable Zi Wei Fields

Recommended expansion:

- Preserve all 12 palaces.
- Preserve each palace's full star lists with:
  - name
  - type
  - brightness
  - mutagen
  - scope
- Preserve spouse palace plus its:
  - opposite palace
  - wealth palace
  - career palace
  - body-palace relationship
- Preserve soul/body palace.
- Preserve current horoscope layers:
  - decadal spouse palace
  - yearly spouse palace
  - monthly spouse palace
  - daily spouse palace
- Build star-weight tables for spouse/recent connection.

### Useful For Physiognomy

Potential mapping targets:

- Spouse palace major star: primary face archetype.
- Minor stars: secondary features.
- Adjective stars: texture, flaw, unusual detail, emotional tone.
- Star brightness: intensity of the feature.
- Mutagen: feature emphasis or transformation.
- Opposite/wealth/career palaces: social presentation and facial polish.
- Soul/body palace relation: how much the partner image mirrors or contrasts the native.
- Decadal/yearly spouse palace: recent connection timing and expression.

This is probably the richest layer for detailed partner/person montage expansion.

## 5. Western Astronomy / Astrology Layer

Library:

```text
astronomy-engine 2.1.19
```

### Current Fields Extracted

Current script extracts:

- UTC date/time.
- Sun:
  - ecliptic longitude
  - tropical sign
- Moon:
  - ecliptic longitude
  - ecliptic latitude
  - tropical sign
- Venus:
  - ecliptic longitude
  - ecliptic latitude
  - tropical sign
- Mars:
  - ecliptic longitude
  - ecliptic latitude
  - tropical sign
- Jupiter:
  - ecliptic longitude
  - ecliptic latitude
  - tropical sign
- Saturn:
  - ecliptic longitude
  - ecliptic latitude
  - tropical sign
- Approximate ascendant.
- Approximate descendant.

### Extractable but Not Yet Used

Astronomy Engine can calculate much more:

- Mercury
- Uranus
- Neptune
- Pluto
- geocentric vectors
- heliocentric vectors
- ecliptic coordinates
- equatorial coordinates
- horizontal coordinates
- sidereal time
- rise/set times
- hour angles
- illumination
- moon phase
- seasons
- elongation
- conjunction/opposition-style relative longitudes
- lunar nodes
- eclipses
- transits of Mercury/Venus
- local horizon positions

### Expandable Astrology Fields

Recommended expansion:

- Add Mercury, Uranus, Neptune, Pluto.
- Add planet-to-planet aspects:
  - conjunction
  - sextile
  - square
  - trine
  - opposition
  - quincunx, optional
- Add orb size and exactness.
- Add relationship-specific aspects:
  - Venus-Mars
  - Venus-Moon
  - Venus-Saturn
  - Mars-Saturn
  - Moon-Saturn
  - Moon-Jupiter
  - Venus-descendant
  - Mars-descendant
- Add current transits against natal:
  - transiting Venus
  - transiting Mars
  - transiting Moon
  - transiting Jupiter
  - transiting Saturn
- Add lunar phase.
- Add planet strength by angular proximity:
  - near ascendant
  - near descendant
  - near MC/IC if house angles are added
- Add house system if needed:
  - whole sign can be implemented relatively simply
  - Placidus or other house systems require additional logic/library

### Useful For Physiognomy

Potential mapping targets:

- Venus: beauty style, softness, lips, skin smoothness, color harmony.
- Mars: jaw, brows, nose, sharpness, athletic tension.
- Moon: eyes, roundness, softness, emotional readability.
- Saturn: bone structure, maturity, restraint, thinness, distance.
- Jupiter: broadness, openness, fullness, warm expression.
- Mercury: quick expression, thinner features, alert eyes.
- Uranus: unusual or asymmetric feature.
- Neptune: dreamy softness, diffused gaze.
- Pluto: intensity, deep-set eyes, magnetic shadow.
- Descendant sign: partner archetype.
- Venus/Mars aspects: attraction tension and facial charisma.
- Moon/Venus aspects: approachable softness.
- Saturn hard aspects: angularity, restraint, older impression.

## 6. Current Relationship Activation Layer

This layer separates spouse from recent incoming connection.

### Current Fields

- `as_of_date`
- current da-yun
- current year pillar
- current month pillar
- current day pillar
- peach-blossom branch
- peach-blossom active
- da-yun spouse-palace clash
- year spouse-palace clash

### Current Use

For spouse:

- Emphasizes long-term stability.
- Uses spouse palace and spouse element.
- Uses descendant maturity signals.

For recent connection:

- Emphasizes timing activation.
- Uses peach-blossom activation.
- Uses da-yun/year clash with spouse palace.
- Uses social/warmth signals.

### Expandable Fields

- Month clash/combine with spouse palace.
- Day clash/combine with spouse palace.
- Current transiting Venus/Mars/Moon against natal points.
- Zi Wei decadal/yearly/monthly spouse palace state.
- Current horoscope mutagens in spouse palace.
- Repeated activation score over a date window.
- Short-term visibility score.
- Long-term stability score.
- Timing uncertainty score.

### Useful For Physiognomy

- Recent connection should use more expression, motion, and social visibility.
- Spouse should use more structural consistency and calmer features.
- Activation can modulate expression more than permanent bone structure.
- Long-term spouse indicators should affect face skeleton more.
- Short-term indicators should affect lighting, expression, styling, and perceived immediacy.

## 7. Current Heuristic Statistical Layer

### Current Scores

The current profile includes:

- `attractiveness_score`
- `attractiveness_band`
- `social_magnetism`
- `relationship_stability`
- `warmth`
- `sharpness`
- `softness`

### Current Estimation Fields

The current profile also includes:

- `age_estimate`
- `nationality_estimate`
- `appearance_estimate`
- `personality_estimate`
- `render_traits`
- `atmosphere`
- `palette`
- `symbols`
- `composition`

### Current Limit

These scores are not population statistics. They are heuristic image-generation indices.

The current face description is shallow:

- face shape
- eyes
- nose
- mouth
- general impression

It is not yet a detailed physiognomy montage.

## 8. Proposed Physiognomy Montage Layer

Add a formal `physiognomy_profile` object to each target profile.

### Proposed Schema

```json
{
  "physiognomy_profile": {
    "face_shape": {
      "category": "balanced oval",
      "face_length": 0.52,
      "face_width": 0.48,
      "lower_face_weight": 0.55,
      "jaw_definition": 0.45,
      "cheek_softness": 0.5
    },
    "forehead": {
      "height": 0.5,
      "width": 0.52,
      "slope": 0.45,
      "hairline": "natural slightly rounded"
    },
    "brows": {
      "thickness": 0.5,
      "angle": 0.35,
      "distance": 0.5,
      "shape": "soft straight"
    },
    "eyes": {
      "size": 0.5,
      "depth": 0.5,
      "outer_corner_angle": 0.35,
      "spacing": 0.5,
      "double_lid_hint": "subtle",
      "gaze_intensity": 0.5
    },
    "nose": {
      "bridge_height": 0.5,
      "bridge_width": 0.5,
      "tip_roundness": 0.5,
      "nostril_width": 0.5,
      "length": 0.5
    },
    "cheekbones": {
      "projection": 0.5,
      "midface_length": 0.5,
      "cheek_volume": 0.5
    },
    "mouth": {
      "width": 0.5,
      "upper_lip_fullness": 0.5,
      "lower_lip_fullness": 0.5,
      "corner_lift": 0.45,
      "expression_tension": 0.45
    },
    "philtrum": {
      "length": 0.5,
      "definition": 0.45
    },
    "jaw_chin": {
      "jaw_width": 0.5,
      "chin_length": 0.5,
      "chin_shape": "soft squared",
      "mandible_strength": 0.5
    },
    "ears": {
      "visibility": "mostly covered",
      "size": 0.5
    },
    "skin_texture": {
      "realism": "natural",
      "pore_visibility": 0.55,
      "complexion_warmth": 0.5,
      "minor_asymmetry": 0.45
    },
    "hair": {
      "color": "natural dark",
      "volume": 0.5,
      "texture": "natural",
      "styling": "understated"
    },
    "expression": {
      "openness": 0.5,
      "warmth": 0.5,
      "reserve": 0.5,
      "social_presence": 0.5
    },
    "overall_impression": {
      "age_band": "late 20s to early 30s",
      "attractiveness_band": "middle",
      "first_impression": "calm, composed, realistic"
    }
  }
}
```

### Recommended Numeric Range

Use `0.0` to `1.0` for feature strength:

- `0.0-0.25`: low / recessed / narrow / soft
- `0.25-0.45`: slightly low
- `0.45-0.55`: balanced
- `0.55-0.75`: slightly high
- `0.75-1.0`: high / pronounced / strong

Keep text labels alongside numeric values so the prompt remains readable.

## 9. Proposed Mapping Categories

### Structural/Bone Fields

Affected mostly by long-term indicators:

- spouse palace
- day branch
- spouse star element
- Zi Wei spouse palace major stars
- Saturn/Capricorn signals
- earth/metal emphasis

Target facial fields:

- face length
- face width
- jaw width
- jaw definition
- chin length
- cheekbone projection
- nose bridge

### Soft Tissue / Skin Fields

Affected by:

- water/moon/venus signals
- fire/warmth signals
- peach blossom
- Zi Wei flower/helper stars

Target facial fields:

- cheek volume
- lip fullness
- skin glow
- complexion warmth
- eye softness
- expression openness

### Sharpness / Tension Fields

Affected by:

- metal
- Mars
- clash/punishment
- tough stars
- Saturn hard signals

Target facial fields:

- brow angle
- eye corner angle
- nose definition
- jaw definition
- asymmetry
- expression tension

### Visibility / Charisma Fields

Affected by:

- fire
- peach blossom
- Venus-Mars signals
- Moon/Leo signals
- social activation

Target facial fields:

- gaze intensity
- eye size
- mouth corner lift
- lighting warmth
- styling visibility
- social presence

### Stability / Reserve Fields

Affected by:

- earth
- Saturn/Capricorn
- spouse palace stability
- long-term spouse indicators

Target facial fields:

- calm expression
- lower face weight
- restrained mouth
- composed gaze
- older visual age
- muted styling

## 10. Spouse vs Recent Connection Weighting

### Spouse Image

Suggested weighting:

- natal spouse palace: high
- spouse star: high
- Zi Wei spouse palace: high
- descendant: medium
- current activation: low-medium
- transits: low

Use for:

- facial structure
- age impression
- long-term atmosphere
- stable personality impression

### Recent Connection Image

Suggested weighting:

- current da-yun/year/month activation: high
- peach blossom/visibility: high
- transiting Venus/Mars/Moon: medium-high
- natal spouse palace: medium
- Zi Wei current spouse palace: medium-high
- long-term stability: medium-low

Use for:

- expression
- lighting
- styling
- immediacy
- social presence
- slight motion/approachability

## 11. Data Quality and Current Problems

### Encoding Issue

Some Korean/Chinese labels are currently mojibake in generated JSON/Markdown.

This affects:

- Korean names in JSON.
- Chinese stem/branch labels.
- Korean explanatory labels.
- report readability.

Before expanding detailed interpretation, fix encoding and output language handling.

### Current Translation Issue

The current profile mixes:

- English prompt labels
- mojibake Chinese/Korean labels
- internal symbolic labels

Recommended fix:

- Keep raw library values as `raw`.
- Add normalized internal values as stable English slugs.
- Add Korean display text separately.

Example:

```json
{
  "raw": "庚辰",
  "slug": "geng-chen",
  "ko": "경진",
  "element": "metal-earth"
}
```

### Current Statistical Issue

The current statistical scores are simple add/subtract heuristics. They should be renamed or documented as:

- `heuristic_indices`
- `symbolic_indices`
- `image_generation_indices`

Avoid implying real statistical population inference unless actual datasets are introduced.

## 12. Recommended Next Implementation Plan

### Phase 1: Field Expansion

Add full extraction objects:

- `saju_extended`
- `ziwei_extended`
- `western_extended`
- `activation_extended`

Keep current output fields for compatibility.

### Phase 2: Stable Normalized Slugs

Normalize:

- stems
- branches
- elements
- ten gods
- Zi Wei star names
- palace names
- mutagens
- brightness
- zodiac signs

### Phase 3: Physiognomy Profile

Add:

- `physiognomy_profile`
- `physiognomy_basis`
- `feature_confidence`
- `feature_source_weights`

### Phase 4: Shape-Locked Prompt Rewrite

Rewrite `photo-prompt.md` and `photo-candidates/*.md` from:

```text
general attractive ordinary Korean man...
```

to:

```text
specific face montage:
face shape, forehead, brows, eyes, nose, cheekbones, mouth, jaw, skin, hair, expression...
```

The prompt must include `STRICT IDENTITY SHAPE LOCK`, generated from `json/visual-identity-contract.json`, so cm/mm values become visible morphology rather than ignored numeric noise.

### Phase 5: Reading Document Upgrade

Update `Build-PartnerReading.mjs` to include:

- source layer summary
- field confidence
- spouse/recent difference table
- physiognomy montage table
- caution note

## 13. References

Local source files:

- `tools/Build-PartnerProfiles.mjs`
- `tools/New-PartnerImages.ps1`
- `tools/Build-PartnerReading.mjs`
- `.agents/skills/myeongri-image/SKILL.md`

Local package docs and type files:

- `node_modules/lunar-javascript/README.md`
- `node_modules/lunar-javascript/lunar.js`
- `node_modules/iztro/README-en_US.md`
- `node_modules/iztro/lib/astro/*.d.ts`
- `node_modules/iztro/lib/data/types/*.d.ts`
- `node_modules/astronomy-engine/README.md`
- `node_modules/astronomy-engine/astronomy.d.ts`

External docs:

- lunar-javascript API: https://6tail.cn/calendar/api.html
- iztro documentation: https://docs.iztro.com/en_US/quick-start.html
- Astronomy Engine README: https://raw.githubusercontent.com/cosinekitty/astronomy/master/README.md
