---
title: "How Slovenia collected thousands of reports on traffic lights: Participatory mapping for urban planning"
metaTitle: "Slovenia Traffic Lights: Participatory mapping for urban planning"
description: See how Slovenian NGOs used a map-based survey to collect thousands of reports about traffic lights from people walking and cycling across Slovenia.
publishedAt: "2026-12-22"
updatedAt: "2026-12-22"
author: Damien Schuster
authorRole: Director of Business Development
authorUrl: https://www.linkedin.com/in/damienschuster/
socialImage: /images/blog/participatory-mapping-slovenia/semafor-brez-for-social.jpg
socialImageAlt: The Semafor brez for! project in Mapperoni with orange markers at crossings across Slovenia
---

When traffic lights and pedestrian crossings are slow, pedestrians and cyclists get impatient and take unneccesary risks. Slow or poorly configured traffic lights are common in every city, but they are often overlooked and underreported.

When researchers in Maribor, Slovenia [investigated an intersection](https://prometnapolitika.si/ko-zelena-ni-samoumevna-kaj-smo-ugotovili-na-terenu/), they found a traffic light that would refuse to turn green unless someone pressed the button. Even then, the wait could be as long as 80 seconds. How can we more easily find and fix problems like this?

The organizers of [Semafor brez for!](https://prometnapolitika.si/kampanja/semafor-brez-for/) launched a nationwide map survey and invited pedestrians and cyclists to report problems at crossings they use in their everyday lives.

In just five weeks, the campaign collected over 2,150 reports across 61 Slovenian municipalities. This blog post shares how they were able to capture such a large volume of high quality feedback using Mapperoni.

## Project at a glance

- **Duration** — 35 days, October to November, 2026
- **Reach** — 2,159 reports after review, across 61 Slovenian municipalities
- **Planning focus** — Active mobility, particularly crossings for people walking and cycling
- **Method** — A nationwide participatory mapping survey and field observations at 15 intersections
- **Software** — Mapperoni for the survey, PostgreSQL and PostGIS for spatial analysis
- **Organizations** — Slovenia’s Coalition for Sustainable Transport Policy (KTPP), including IPoP and CIPRA Slovenia

![Blue markers show reports across Slovenia, with the largest cluster around Ljubljana.](/images/blog/participatory-mapping-slovenia/slovenia-traffic-light-reports.webp)

*The coalition’s [interactive results map](https://prometnapolitika.si/karta/semafor-brez-for/) groups Mapperoni reports by location. Larger circles indicate more reports.*
## From 15 intersections to a nationwide survey

The citizen science campaign was led by the [Coalition for Sustainable Transport Policy (KTPP)](https://prometnapolitika.si/kdo-smo/), coordinated by Špela Berlot Veselko, director of [CIPRA Slovenia](https://www.cipra.org/sl/cipra/slovenija). Among its partners is [IPoP – Institute for Spatial Policies](https://www.ipop.si/en/about-us/), a Slovenian nonprofit working in sustainable urban development, mobility and public participation.

![Pedestrian crossing at Cesta proletarskih brigad and Ljubljanska ulica in Maribor.](/images/blog/participatory-mapping-slovenia/maribor-pedestrian-crossing.webp)

*The junction where cyclists found a faster way across. Photograph by Blaž Gamse, IPoP, from the [coalition’s field study](https://prometnapolitika.si/ko-zelena-ni-samoumevna-kaj-smo-ugotovili-na-terenu/).*

Before launching the survey, the team conducted field observations at 15 intersections in Ljubljana, Maribor and Kranj. They measured signal timings, tested push buttons and countdown displays, and observed how pedestrians and cyclists used the crossings.

At one crossing along a school route in Ljubljana, pedestrians waited 90 seconds for just 12 seconds of green. During the morning rush, 23 of the 282 pedestrians observed crossed on red. In Kranj, the team recorded a red light lasting 100 seconds, followed by seven seconds of green.

These observations helped inform the design of the survey. Rather than asking residents to measure signal timings themselves, the team focused on problems people could easily recognize and describe from their everyday experiences.

## Collecting public feedback through participatory mapping

The coalition used a map-based survey, an approach commonly known as public participation GIS (PPGIS). Participants marked a crossing on the map and answered four questions:

1. **What happens at this light?** Participants could select multiple issues, such as excessive waiting times, short green lights, mandatory button presses, unclear button feedback or cars receiving a green light first.
2. **How do you cross here?** The team could compare experiences across different modes of transport.
3. **Does the problem make the crossing feel less safe?**
4. **How does it affect you?** Participants could describe their experiences in their own words.

Blaž Gamse of IPoP told us that setting up the survey in Mapperoni took him a couple of hours.

The coalition [launched the campaign](https://prometnapolitika.si/naj-bo-vsak-semafor-brez-for/) with a press conference. News coverage helped attract around 400 reports in the first two days, followed by radio coverage and videos from social media creators. After 22 days, the team had collected [nearly 2,000 reports](https://planbzaslovenijo.si/podnebni-novicnik-november-2026/).

The organizers also encouraged participants to report crossings that had already been marked. This helped the team identify locations where multiple people experienced the same problems.

![Orange pins on the original Mapperoni map of crossings with a message thanking participants in Slovenian.](/images/blog/participatory-mapping-slovenia/mapperoni-campaign-map.webp)

*The [coalition’s Mapperoni project](https://app.mapperoni.com/t/KTPP/p/Semafor_brez_for) after the survey closed. Visitors can still explore the individual reports.*

## What 2,159 traffic light reports revealed

According to the coalition's [published findings](https://prometnapolitika.si/vec-kot-2100-problematicnih-semaforjev/), pedestrians accounted for 62% of reports, cyclists for 32%, and drivers and other road users for approximately 6%. Excessive waiting times were the most commonly reported problem, appearing in nearly half of all submissions.

Ljubljana accounted for more than 60% of reports, an important consideration when comparing results across municipalities.

![Reports by municipality, with Ljubljana at 1,344, Maribor at 251, Kranj at 106, Novo mesto at 59 and Domžale at 43.](/images/blog/participatory-mapping-slovenia/reports-by-municipality.svg)

The intersection of Celovška cesta and Rakuševa ulica in Ljubljana received 95 reports alone. Almost everyone who reported the crossing complained about the short green light. One pedestrian described older residents beginning to cross before the light turned green because they were worried they would not have enough time to reach the other side.

Across Slovenia, 90% of reports associated the problems with reduced road safety. Participants frequently raised concerns about children on school routes, older pedestrians and people with limited mobility. Cyclists described having to get off their bikes to reach push buttons or encountering sensors that failed to detect them.

The survey was open to everyone and participation was voluntary. Consequently, the findings are not statistically representative of Slovenia's transport infrastructure. The number of reports in a particular area may reflect both the quality of its crossings and the reach of the campaign.

Nevertheless, the reports provide valuable local knowledge and a starting point for investigating problems that might otherwise go unnoticed.

## Analyzing participatory mapping data with GIS

Throughout the campaign, Gamse reviewed submissions daily to remove incomplete or accidental entries. Following the survey, the team excluded points outside Slovenia, two points without corresponding traffic lights and eight submissions without answers.

The final dataset contained 2,159 reports.

According to the [published dataset documentation](https://doi.org/10.5281/zenodo.25086619), the team used Claude to categorize free-text responses and PostgreSQL with PostGIS to perform spatial analysis.

The resulting dataset was published as two spatial layers:

- Individual reports at their original locations.
- Clusters of reports located within 50 meters of one another.

This allowed the team to identify frequently reported intersections while preserving the individual experiences of participants.

At one intersection in central Maribor, for example, three of five pedestrian reports mentioned excessive waiting times. A cyclist reporting the same intersection described a different problem: it was unclear whether pressing the button had registered a request to cross.

![The Maribor map popup summarizes six reports at one intersection.](/images/blog/participatory-mapping-slovenia/maribor-crossing-reports.webp)

*All six reports associated the problems with reduced road safety. [Explore central Maribor on the coalition’s map](https://prometnapolitika.si/karta/semafor-brez-for/#15/46.5603/15.6470).*

## From public participation to transport policy

The coalition plans to share its findings and recommendations with Slovenian municipalities.

Its [proposals for improving traffic lights](https://prometnapolitika.si/kampanja/semafor-brez-for/) include:

- Automatic green signals for pedestrians and cyclists whenever safe to cross alongside parallel vehicle traffic.
- A maximum recommended waiting time of 60 seconds.
- At least one second of green light per meter of crossing distance.
- Retaining push buttons for useful additional functions, including audible and tactile signals for blind and partially sighted pedestrians.

The spatial data can help municipalities identify where to focus their efforts. At the Maribor intersection mentioned above, for instance, a traffic engineer could investigate both the length of the signal cycle and whether the push button provides adequate feedback.

By combining residents' experiences with field observations and technical assessments, municipalities can better understand how their transport infrastructure works in practice.

## How to design a participatory mapping survey for transport planning

For urban planners and public participation practitioners considering a similar project, the Slovenian campaign offers several practical lessons.

### 1. Start with a focused research question

A clearly defined problem makes it easier for residents to contribute meaningful feedback and for planners to analyze the results.

Consider what the responsible authority can realistically change. If a municipality is reviewing pedestrian signal timings, for example, ask residents where they experience excessive waiting times or difficulty crossing.

Test your questions through a few site visits before launching the survey.

### 2. Collect structured, location-specific feedback

[Create a map layer](/docs/maps) with a short list of common problems, a question about transport mode and an optional comment field.

Allow participants to select multiple issues at the same location. This makes it possible to identify recurring problems without losing the detail provided by individual experiences.

Test the survey on mobile devices, particularly when participants need to report several different locations.

### 3. Reach people through different channels

The Slovenian campaign benefited from a combination of press coverage, radio and social media. Its rapid uptake illustrates how important communication is to a participatory mapping exercise.

Monitor the geographical distribution of submissions while the survey is running. Where participation is low, consider working with schools, neighborhood associations, cycling organizations and disability advocacy groups to reach people who may not otherwise hear about the project.

### 4. Clean and analyze the spatial data

Preserve a copy of the [original survey export](/docs/export-data) and document any exclusions.

GIS software such as QGIS or PostGIS can help identify clusters of reports, compare different types of feedback and summarize findings by municipality or neighborhood.

When grouping nearby reports, consider the scale of the infrastructure being studied. A 50-meter grouping distance might work well for some intersections but combine separate crossings in a dense urban area.

### 5. Verify findings and communicate the results

Use the reports to guide fieldwork and investigate recurring problems. Where appropriate, combine residents' feedback with infrastructure assessments, traffic data and applicable design guidelines.

Share the findings with the responsible authorities and communicate any subsequent decisions or improvements back to participants.

This gives residents an opportunity to see how their contributions informed the planning process.

## Campaign resources

- [Explore the interactive map of traffic lights in Slovenia](https://prometnapolitika.si/karta/semafor-brez-for/)
- [Learn more about the Semafor brez for! campaign](https://prometnapolitika.si/kampanja/semafor-brez-for/)
- [Read the coalition's official findings](https://prometnapolitika.si/vec-kot-2100-problematicnih-semaforjev/)
- [Read the original field study](https://prometnapolitika.si/ko-zelena-ni-samoumevna-kaj-smo-ugotovili-na-terenu/)
- [Download the spatial datasets on Zenodo](https://doi.org/10.5281/zenodo.25086619), available under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0)

*Research note: We interviewed Blaž Gamse of IPoP on December 22, 2026, and consulted the coalition's publications, interactive map and dataset documentation.*

Planning a similar project? [Mapperoni's participatory mapping tool](/) lets you collect location-specific feedback and export the results for GIS analysis.
