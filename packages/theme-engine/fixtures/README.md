# Theme fixtures

Test inputs for the theme engine. Do not use them as examples of good brand work.

| Folder      | Purpose                                                                                                                                                                                    |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `northstar` | Finance. Blue-indigo (#3b43b8), 8 px radius, Inter. The PRD demo blue (#2548b8) is within 10° of the kit's info colour, which the hue guard does not cover, so it passes (a test holds it) |
| `trailhead` | Commerce. Orange, 4 px radius, Arial                                                                                                                                                       |
| `bloom`     | Lifestyle. Purple, 16 px radius, Georgia. The PRD demo used 22 px; the platform maximum is 16 px                                                                                           |
| `baseline`  | The required fields and nothing else. Must compile to the Nuxt UI default                                                                                                                  |
| `broken/*`  | One failure each. `expected.json` holds the error `code` the engine must report and the plan step that builds the check                                                                    |

Colours use the DTCG 2025.10 colour object. Fonts here are names from the approved list; uploaded font files are added in Step 03.
Failures that need a large or generated input (zip bombs, path traversal, oversized files) are built inside the tests, not stored here.
