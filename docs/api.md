# API

The API gives a program the values of μND as JSON files, read with an HTTP GET
request, without a key or an account. The files of a whole version are on
[Downloads](https://ribf.riken.jp/muon/downloads/).

## Files

Every address starts with `https://mund-wg.github.io/mund/`. The folder after
`api/` names the version of the data: `latest` is the development version,
which follows every change to the data, and `v1`, `v2` … are the stable
versions, whose data never change ([Versions and citing](versioning.md)).

| Address | Description | Example |
|---|---|---|
| `api/versions.json` | the list of the versions | [🔗](https://mund-wg.github.io/mund/api/versions.json) |
| `api/<version>/info.json` | a version: its number, date, citation, licence and numbers of entries | [🔗](https://mund-wg.github.io/mund/api/latest/info.json) |
| `api/<version>/LT/index.json` | the elements, nuclides, kinds of data and sources of a version | [🔗](https://mund-wg.github.io/mund/api/latest/LT/index.json) |
| `api/<version>/LT/<element>.json` | all entries of an element | [🔗](https://mund-wg.github.io/mund/api/latest/LT/Si.json) |
| `api/<version>/LT/<element>-<mass>.json` | all entries of a nuclide | [🔗](https://mund-wg.github.io/mund/api/latest/LT/Si-28.json) |
| `api/<version>/LT/<element>-nat.json` | all entries of targets of natural isotopic abundance | [🔗](https://mund-wg.github.io/mund/api/latest/LT/Si-nat.json) |
| `api/<version>/LT/<kind>.json` | all entries of one kind of data | [🔗](https://mund-wg.github.io/mund/api/latest/LT/evaluated.json) |
| `api/<version>/LT/entry/<DataID>.json` | one data entry, by its current DataID | [🔗](https://mund-wg.github.io/mund/api/latest/LT/entry/e489422fdeb4.json) |
| `api/<version>/LT/meta/<MetaID>.json` | one source (a metadata record, by its MetaID) with all its entries | [🔗](https://mund-wg.github.io/mund/api/latest/LT/meta/4d2ed5c83736.json) |

`<kind>` is `experiment`, `theory`, `curated` or `evaluated`; a kind without
entries has no file. Addresses are case-sensitive (`Si`, not `si`), and an
address without a file is answered with HTTP status 404.

### Contents of the files

The three lists:

| File | Members |
|---|---|
| `api/versions.json` | `versions[].label`: the version as the addresses name it. `versions[].version`: the version number. `default`: the label of the newest stable version, or `latest` while there is none |
| `info.json` | `label`, `version`, `kind`, `commit`, `date`, `citation` and `dataLicence`, as in the files of entries (below). `sublibraries`: the numbers of entries of each sub-library. `files.LT`: the path of `LT/index.json`. `data`: the path of the folder of the download files |
| `LT/index.json` | `elements[]` with their `nuclides[]`, and `sources[]`, each with the `file` of its entries. `counts`: the numbers of entries under the codes `EXP`, `TH`, `CUR` and `EVAL`, zero included. A source gives its `metaId`, `datasetType`, `bibId`, short `reference` and number of `entries`. `datasetTypes`: the file of each kind that has entries, under the name of the kind |

A path in these files starts at the folder of the file that gives it.

The other files hold entries and have the same members
(`"format": "muND/api/LT/1"`):

| Member | Content |
|---|---|
| `label`, `version`, `kind`, `commit`, `date` | the version of the data; `kind`: `release` (a stable version) or `development` |
| `citation` | the texts of [How to cite](https://ribf.riken.jp/muon/#cite), in the style of Physical Review: `paper` (the project paper) and `database` (this version; in the file of one entry it links to that entry in the Explorer) |
| `dataLicence` | the data licence, or `null` when none is specified |
| `selection` | what the file holds, for example `{"nuclide": "Si-28", "element": "Si", "z": 14, "mass": 28, "isomer": 0, "entries": 3}` |
| `bibliography` | the references of these entries |
| `meta` | the metadata records of these entries. `meta[].file`: the path of the source file of the record below `data/<version>/raw/` in the download files |
| `data` | the entries as published in `LT.json` ([Data format](data-format.md#6-published-files)), each with one more member, `converted` |

`converted` holds the lifetime, capture rate and capture probability computed
from the value of the source (`observable`), and the Huff factor used, as in
the CSV columns of the same names
([Data format](data-format.md#derived-columns)). It is `null` when the value
cannot be converted:

```json
"converted": {
  "huff_factor": 0.9924, "huff_source": "nuclide",
  "lifetime_ns": 743.9, "lifetime_ns_unc": 5.0,
  "capture_rate_us-1": 0.892556, "capture_rate_us-1_unc": 0.00903526,
  "capture_probability_pct": 66.3972, "capture_probability_pct_unc": 0.225855
}
```

## Usage

The capture rate in Si-28 of every entry, with its uncertainty, in µs⁻¹
(Python, standard library):

```python
import json
from urllib.request import urlopen

base = "https://mund-wg.github.io/mund/api/latest/LT/"
si28 = json.load(urlopen(base + "Si-28.json"))
for entry in si28["data"]:
    c = entry["converted"]
    if c is None:
        print(entry["datasetType"], "capture rate unavailable")
    else:
        print(entry["datasetType"], c["capture_rate_us-1"], c["capture_rate_us-1_unc"])
```

The address of the file of every nuclide of the default version, found through
the lists:

```python
import json
from urllib.request import urlopen

site = "https://mund-wg.github.io/mund/"
version = json.load(urlopen(site + "api/versions.json"))["default"]
index = json.load(urlopen(f"{site}api/{version}/LT/index.json"))
for element in index["elements"]:
    for nuclide in element["nuclides"]:
        print(nuclide["nuclide"], f"{site}api/{version}/LT/" + nuclide["file"])
```

The CSV file of a version, with pandas:

```python
import pandas as pd

lt = pd.read_csv("https://mund-wg.github.io/mund/data/latest/csv/LT.csv")
evaluated = lt[lt.datasetType == "evaluated"]
```

The command line, with curl and jq:

```sh
curl -s https://mund-wg.github.io/mund/api/latest/LT/evaluated.json \
  | jq '.data[] | [.nuclide.element, .nuclide.mass, .converted."capture_rate_us-1"]'
```
