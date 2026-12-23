# Where the lists come from

`tools/data.py` turns two open data sets into the files in `data/`. Both allow commercial use with
credit, and the app shows the same credit under "ที่มาของข้อมูล".

| List                                                                       | Source                                                                      | Version                                    | Licence                                                    |
| -------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------ | ---------------------------------------------------------- |
| CPU, GPU, motherboard, RAM, storage, PSU, cooler, case, fan, monitor, gear | [BuildCores OpenDB](https://github.com/buildcores/buildcores-open-db)       | `ef7e601b78875a931a4ad9fa1ccce7000f3e5ecf` | [ODC-By 1.0](https://opendatacommons.org/licenses/by/1-0/) |
| Laptop, desktop                                                            | [linuxhw/DMI](https://github.com/linuxhw/DMI) by the Linux Hardware Project | `57b21bc6fdd863380e99c228c22aafcd1509528c` | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)  |

Do not move BuildCores OpenDB past that commit: later versions use CC BY-NC-SA, which forbids
commercial use.

Changes made to the data: columns the app does not show were dropped, names and units were cleaned,
values outside a possible range became empty, and laptop and desktop reports of the same model were
merged into one row.

To rebuild, download both archives at those commits and run this from `apps/hardware`:

```
python -I tools/data.py <buildcores.tar.gz> <linuxhw-dmi.tar.gz> data
```

Then `python -I tools/starters.py` writes `src/lib/starters.json`, the three ready-made computers on the
first screen.

Gear means keyboard, mouse, headphones, speakers, webcam, microphone, mousepad, desk and chair. Many of their fields are empty upstream and show as no data. The 3D pictures are drawn by the app from the listed sizes, with a standard shape where a size is missing.
