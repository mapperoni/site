---
title: "Participatory mapping in urban planning: How Slovenia collected 2,150+ reports on traffic lights"
metaTitle: "Participatory Mapping in Urban Planning: Slovenia Case Study"
description: Learn how Slovenian NGOs used a participatory mapping survey to collect over 2,150 reports on pedestrian and cyclist infrastructure across 61 municipalities.
publishedAt: "2026-12-22"
updatedAt: "2026-12-22"
author: Damien Schuster
authorRole: Director of Business Development
authorUrl: https://www.linkedin.com/in/damienschuster/
socialImage: /images/blog/participatory-mapping-slovenia/semafor-brez-for-social.jpg
socialImageAlt: The Semafor brez for! project in Mapperoni with orange markers at crossings across Slovenia
---

At one intersection in Maribor, Slovenia, cyclists found a curious shortcut. They rode farther down the road to a crossing without traffic lights. Even with the detour, they got across faster.

At the junction of Cesta proletarskih brigad and Ljubljanska ulica, [field observers](https://prometnapolitika.si/ko-zelena-ni-samoumevna-kaj-smo-ugotovili-na-terenu/) found that people could wait indefinitely unless someone pressed the button. Even after pressing it, they sometimes waited another 80 seconds.

Where else in Slovenia were traffic lights shaping the routes people took to school, work or the shops? The organizers of [Semafor brez for!](https://prometnapolitika.si/kampanja/semafor-brez-for/) asked people to mark troublesome crossings on a map and describe what happened there. In five weeks, people marked crossings in 61 municipalities.

## Project at a glance

- **Duration** — 35 days, October 22 to November 25, 2026
- **Reach** — 2,159 reports after review, across 61 Slovenian municipalities
- **Planning focus** — Active mobility, particularly crossings for people walking and cycling
- **Method** — A nationwide participatory mapping survey and field observations at 15 intersections
- **Software** — Mapperoni for the survey, PostgreSQL and PostGIS for spatial analysis
- **Organizations** — Slovenia’s Coalition for Sustainable Transport Policy (KTPP), including IPoP and CIPRA Slovenia

![Blue markers show reports across Slovenia, with the largest cluster around Ljubljana.](/images/blog/participatory-mapping-slovenia/slovenia-traffic-light-reports.webp)

*The coalition’s [interactive results map](https://prometnapolitika.si/karta/semafor-brez-for/) groups Mapperoni reports by location. Larger circles indicate more reports.*

## From 15 intersections to a national survey

The [Coalition for Sustainable Transport Policy](https://prometnapolitika.si/kdo-smo/) led the citizen science campaign. Špela Berlot Veselko, director of [CIPRA Slovenia](https://www.cipra.org/sl/cipra/slovenija), coordinates the coalition. One of its partners, [IPoP – Institute for Spatial Policies](https://www.ipop.si/en/about-us/), is a Slovenian nonprofit that helps communities and public agencies work together on urban planning, sustainable mobility and public participation.

![Pedestrian crossing at Cesta proletarskih brigad and Ljubljanska ulica in Maribor.](/images/blog/participatory-mapping-slovenia/maribor-pedestrian-crossing.webp)

*The junction where cyclists found a faster way across. Photograph by Blaž Gamse, IPoP, from the [coalition’s field study](https://prometnapolitika.si/ko-zelena-ni-samoumevna-kaj-smo-ugotovili-na-terenu/).*

Before the survey opened, the team studied 15 intersections in Ljubljana, Maribor and Kranj. They timed the lights, tested push buttons and countdown displays, and watched how people crossed.

On a school route in Ljubljana, the team recorded 90 seconds of red and 12 seconds of green. During the morning rush, observers counted 282 pedestrians at one crossing there and saw 23 crossings on red. In Kranj, one signal stayed red for 100 seconds and green for seven.

Observations like these gave the team a way to ask about signal timing in everyday language. Someone who walks the same route every morning can identify exactly where they feel rushed, even if they’ve never timed the light.

## What people could tell planners with a pin

The coalition used a map-based survey, a form of public participation GIS (PPGIS). People located a crossing on a map, then answered four questions about that specific place.

1. **What happens at this light?** People could flag several problems, including a long wait, a short green, a mandatory button press, unclear feedback from the button or drivers getting the green first.
2. **How do you cross here?** This let the team compare the experience of walking with that of cycling.
3. **Does the problem make the crossing feel less safe?**
4. **How does it affect you?** People could explain what they did differently as a result.

The [campaign launch announcement](https://prometnapolitika.si/naj-bo-vsak-semafor-brez-for/) invited people across Slovenia to contribute. Blaž Gamse of IPoP told us he set up the Mapperoni survey in a couple of hours. A press conference and prominent news coverage helped bring in around 400 entries in the first two days. Radio coverage and short videos from social media creators spread the invitation further. By day 22, the team had [nearly 2,000 entries](https://planbzaslovenijo.si/podnebni-novicnik-november-2026/).

The organizers gave one particularly useful instruction. **If someone had already marked your crossing, mark it again.**

![Orange pins on the original Mapperoni map of crossings with a message thanking participants in Slovenian.](/images/blog/participatory-mapping-slovenia/mapperoni-campaign-map.webp)

*The [coalition’s Mapperoni project](https://app.mapperoni.com/t/KTPP/p/Semafor_brez_for) after submissions closed. Visitors can still explore the reports.*

## What 2,159 traffic light reports revealed

In its [December 21 findings](https://prometnapolitika.si/vec-kot-2100-problematicnih-semaforjev/), KTPP reported that pedestrians contributed 62% of entries, cyclists 32% and drivers and other road users about 6%. Nearly half of all reports mentioned excessive waits for green.

Ljubljana alone accounted for more than three in five of the reports. That concentration matters when comparing results across municipalities.

![Reports by municipality, with Ljubljana at 1,344, Maribor at 251, Kranj at 106, Novo mesto at 59 and Domžale at 43.](/images/blog/participatory-mapping-slovenia/reports-by-municipality.svg)

At the junction of Celovška cesta and Rakuševa ulica in Ljubljana, **one intersection attracted 95 reports**. Almost everyone who flagged it said the green ended too soon. A pedestrian described older residents starting across while the light was still red because they feared they wouldn’t make it to the other side in time.

Across the country, 90% of entries linked the reported problem to feeling less safe. People raised concerns about children on school routes and people with limited mobility. Some cyclists described having to dismount to reach a button. Others said sensors failed to detect them.

These figures describe reports. The same person could mark several crossings, and several people could mark the same crossing. The open, voluntary survey tells planners where people spoke up. It cannot establish the share of all Slovenian crossings with a particular problem. A quiet patch on the map could just as easily reflect who heard about the survey as how well the lights work there.

## How the team grouped nearby reports

Gamse reviewed submissions daily for incomplete or accidental entries. After exporting the data, the team removed points outside Slovenia, two isolated points without traffic lights and eight pins with no answers. That left 2,159 reports.

The [dataset notes](https://doi.org/10.5281/zenodo.25086619) explain how the analysts used Claude to categorize unstructured answers into separate columns and PostgreSQL with PostGIS for spatial analysis. They published two map layers. One preserves the individual pin locations. The other groups reports up to 50 meters apart.

That second layer makes it easy to spot busy clusters. The individual reports explain why a cluster matters. At one intersection in central Maribor, three of five pedestrian reports flagged a long wait. The cyclist who marked the same crossing couldn’t tell whether the button had registered a press.

![The Maribor map popup summarizes six reports at one intersection.](/images/blog/participatory-mapping-slovenia/maribor-crossing-reports.webp)

*All six reports said the problem made the crossing feel less safe. [Explore central Maribor on the coalition’s map](https://prometnapolitika.si/karta/semafor-brez-for/#15/46.5603/15.6470).*

## What municipalities can do with the findings

The coalition plans to share recommendations with municipalities. It [advocates for automatic green signals](https://prometnapolitika.si/kampanja/semafor-brez-for/) for pedestrians and cyclists, waits of at most 60 seconds and at least one second of green per meter of crossing. Buttons could still activate audible and tactile signals for blind and partially sighted pedestrians.

For a signal engineer visiting that Maribor intersection, the six reports suggest two distinct checks. Time the wait from different points in the signal cycle. Then approach on a bicycle and see whether the button gives clear feedback from the saddle.

## How to design a participatory mapping survey for transport planning in 5 steps

### 1. Focus on one decision

Ask the agency responsible for the infrastructure what it can change. If the next review covers pedestrian signal timing, ask residents where they feel hurried and which direction they’re crossing. Try the question at a few crossings first.

### 2. Collect structured feedback at each location

[Set up a point layer](/docs/maps) with a short list of issues, a travel mode question and room for a comment. Let people select multiple issues. Test whether someone can report two different crossings on a phone and give each its own answers.

### 3. Promote the survey beyond the launch

Give local media a concrete example and a direct link to the map. Check coverage during the first week. Ask schools, disability groups and neighborhood associations in places with few reports to share the invitation.

### 4. Clean and group the data in GIS

Keep a copy of the [original survey export](/docs/export-data). Import the point CSV into QGIS with longitude as X and latitude as Y. Document exclusions, then test your grouping distance against a handful of familiar junctions. A 50-meter radius could combine two separate crossings on a short city block.

### 5. Check sites and connect findings to decisions

Visit the crossing at the time people mention. Record the approach, signal timings and button behavior. Send the responsible agency a short list of sites with the observations, proposed changes and a review date. Publish an update so residents can see which requests the agency investigated.

## Campaign resources

- [Explore the interactive map of traffic lights in Slovenia](https://prometnapolitika.si/karta/semafor-brez-for/)
- [Read KTPP’s December 21 results announcement](https://prometnapolitika.si/vec-kot-2100-problematicnih-semaforjev/)
- [Download the two spatial layers on Zenodo](https://doi.org/10.5281/zenodo.25086619), available under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

*Research note — We spoke with Blaž Gamse of IPoP on December 22, 2026. We checked the campaign timeline, findings and analysis methods against KTPP’s publications, the public map and the dataset documentation.*

Planning a similar project? [Mapperoni’s participatory mapping tool](/) lets you collect feedback at specific locations and export the responses for GIS analysis.
