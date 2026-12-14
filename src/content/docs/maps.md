---
title: Maps & layers
description: Set up map layers so respondents can drop pins, answer questions about each place, and add photos.
---

A map page lets respondents add information to a shared map. Use layers to organize what they can add. {% .lead %}

See how [436 residents in Hrastnik, Slovenia, mapped summer hot spots](/blog/hrastnik-heat-mapping-case-study) by dropping pins on streets, paths, and public spaces.

## Add a map page

In the project editor, click **Insert Page** and choose **Map Page**. Then click **Edit Map** on the new page.

The Map Editor shows the page content beside the map. Use the layer panel to add and configure layers, and open **Map Settings** to control the basemap and initial view.

{% next-image src="/images/docs/map-editor.png" width=2048 height=1536 alt="Map Editor showing page content, the map, configured layers, Add Layer, and Map Settings" /%}

## Add layers

Click **Add Layer** to create a point layer. A layer is a category for pins on the map. For example, someone using mapperoni to create a "Fix Me" survey might add separate layers for _Repairs_, _Cleanups_, or _Other issues_. When someone adds a pin, they choose the layer it belongs to.

Open a layer to give it a clear name and optional description. You can also add form fields to collect details for every pin in that layer, such as a description, photo, or contact information.

Choose **Photo** or **File** to collect files with each feature. Set the number allowed in **Field Settings**. See [Photos & files](/docs/uploads) for formats, limits, and access.

**File** answers stay private even on public layers. Only project team members and respondents authorized to edit the feature can download its saved files. In read-only feature details, visible File questions show only an upload count, including zero; filenames and download links stay private. Public map visitors can see **Photo** answers where the feature and field are visible.

Use the color button beside a layer to change its color. From the same menu, you can:

- Hide the layer to remove it from the public map and stop new responses while keeping its existing data in the editor.
- Choose whether pins are visible to everyone or only to the person who added them.

## Map settings

Open **Map Settings** to choose a vector or satellite basemap. You can ask for the respondent's device location when the map opens, or set a custom center and zoom level. Use **Capture Current Extent** to use the view you are looking at now.

Keep layer names short and specific. Respondents see them when deciding what to add to the map.
