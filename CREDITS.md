# Credits

## Artwork images (`assets/art/`)
Reproductions of paintings and prints that are in the public domain:
Claude Monet, Vincent van Gogh, Katsushika Hokusai, Edvard Munch, Henri Matisse,
J. M. W. Turner, Wassily Kandinsky and Francis Picabia. The image files were
taken from these open-source repositories:
[gordicaleksa/pytorch-neural-style-transfer](https://github.com/gordicaleksa/pytorch-neural-style-transfer),
[jcjohnson/neural-style](https://github.com/jcjohnson/neural-style),
[titu1994/Neural-Style-Transfer](https://github.com/titu1994/Neural-Style-Transfer),
[Kautenja/neural-stylization](https://github.com/Kautenja/neural-stylization) and
[lengstrom/fast-style-transfer](https://github.com/lengstrom/fast-style-transfer).

## Optional museum scanner

Iris resizes reference images, normalizes metadata and computes image embeddings from these collections.

- [The Metropolitan Museum of Art Open Access](https://huggingface.co/datasets/metmuseum/openaccess), [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
- [Art Institute of Chicago public domain dataset](https://huggingface.co/datasets/links-ads/artic-dataset), compiled by [LINKS Foundation](https://linksfoundation.com/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Original public-domain images and metadata from the [Art Institute of Chicago](https://www.artic.edu/open-access/open-access-images).
- [DINOv2 Giant](https://huggingface.co/facebook/dinov2-giant) by Meta and [The Met’s precomputed Giant embeddings](https://huggingface.co/datasets/metmuseum/openaccess-embeddings-dinov2-giant) (CC0).

### International reference supplement

The [collection directory](scanner/collections.csv) draws on [WikiProject sum of all paintings](https://www.wikidata.org/wiki/Wikidata:WikiProject_sum_of_all_paintings/Collections_by_number_of_illustrated_paintings) and additional museum identifiers. Titles, creator names, dates and collection relationships come from [Wikidata structured data](https://www.wikidata.org/wiki/Wikidata:Licensing) under CC0. The [reference manifest](scanner/world.csv) records each artwork’s numeric Wikidata ID, collection ID, [Wikimedia Commons](https://commons.wikimedia.org/) filename, file identifier and reported public-domain or CC0 status. Iris resizes images and creates embeddings on the scanner server.

### European reference supplement

Iris uses resized Wikimedia Commons reproductions of public-domain paintings. The [reference manifest](scanner/europe.csv) lists the artist, work, date and exact Commons filename. To inspect a source and its rights statement, append the filename to [the Commons file namespace](https://commons.wikimedia.org/wiki/File:). For example, see [Van Gogh’s Irises](https://commons.wikimedia.org/wiki/File:Irissen_-_s0050V1962_-_Van_Gogh_Museum.jpg).

Van Gogh collection listings and titles were selected and adapted from [List of works by Vincent van Gogh](https://en.wikipedia.org/wiki/List_of_works_by_Vincent_van_Gogh) by [Wikipedia contributors](https://en.wikipedia.org/w/index.php?title=List_of_works_by_Vincent_van_Gogh&action=history). The adapted list is available under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Collection names identify the sources of artworks and do not imply a museum endorsement.

## Modern collections and exhibition catalogues

- [Cleveland Museum of Art](https://www.clevelandart.org/open-access-api) images marked CC0 and [National Gallery of Art, Washington](https://github.com/NationalGalleryOfArt/opendata) primary images marked open access. Iris creates reduced previews and DINOv2 embeddings locally.
- [The Museum of Modern Art](https://github.com/MuseumofModernArt/collection) and [Whitney Museum of American Art](https://github.com/whitneymuseum/open-access) provide CC0 catalogue data. Iris uses these sources for titles, artists and dates only.
- The Whitney’s [exhibition listings](https://whitney.org/exhibitions) and individual galleries linked from Iris supply exhibition-specific artwork credits. Local import manifests retain the source URLs. Gallery image processing is disabled by default. Approved sources can provide temporary inputs to the scanner, which retains vectors and credits and links to the individual artwork pages.
