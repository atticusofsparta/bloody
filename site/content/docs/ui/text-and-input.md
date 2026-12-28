---
title: Text and input
description: Show text in the size you want, and let the reader write some.
icon: pencil
---

## Show text

::ui[text]{height=260 title="Text in several styles" source}

A large title, three short labels in medium, grey and monospace, and a paragraph. The slider sets the width of the paragraph, which breaks into more lines as it gets narrower.

`v.label(text)` is plain text. `v.text(key, text, style)` takes a style. `ui.Font.sized(points, face)` makes a font, and the faces are `ui.FACE_REGULAR`, `FACE_MEDIUM`, `FACE_SEMIBOLD`, `FACE_BOLD`, `FACE_LIGHT` and `FACE_MONO`. Text without a color takes the one of the window's theme.

## Let the reader write

::ui[field]{height=170 title="A form with one field" source}

A field with **Send** and **Clear** beside it. Below it stands how many bytes the text takes, and after **Send** or Enter a greeting.

The text lives in your model, in a `ui.TextField`. The field sends every edit as a `ui.FieldChange`, and `on` applies it:

```blood
Msg.Edit(change) => { let _ = s.name.apply_change(change) }
```

This keeps the selection, undo and the input methods for other scripts right. Read the text from `value`, and set it with `set(text)`, which also forgets what could be undone.

| Function | Is for |
|---|---|
| `ui.kit.field(mut v, key, label, field, theme, send)` | One line of text in the look of the kit |
| `v.text_field(key, label, field, spec, send)` | The same in a look of your own |
| `v.field(key, label, value, spec, send)` | A field that hands you the whole new text, for a model that holds a `str` |

The label is said by a screen reader and is not drawn. Write it above the field.

## Listen for keys

`v.key(key, mods, msg)` sends a message when a key is pressed anywhere in the window. `v.on_key(key, mods, msg)` belongs to the control declared before it, and is heard while that has the focus. `ui.Mods { cmd: true }` stands for Command on a Mac and Ctrl elsewhere.
