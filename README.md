# Frippery Move Clock — login race fix

Patched fork of the [Frippery Move Clock](https://extensions.gnome.org/extension/2/move-clock/) GNOME Shell extension that fixes the clock staying in the centre of the panel on login.

## The bug

On Ubuntu 24.04 / GNOME 46+, the clock stays centred at the top of the panel after login even though the extension is enabled. Toggling the extension off and on manually moves it to the right. The extension runs before GNOME Shell has finished placing the centre box, so the move silently no-ops.

Symptoms:

- Clock visible in the centre of the panel after fresh login.
- Disabling and re-enabling the extension via `gnome-extensions disable/enable Move_Clock@rmy.pobox.com` (or the Extensions app) puts it on the right.
- No error in `journalctl /usr/bin/gnome-shell -b 0`.

## The fix

Wrap the move logic in `enable()` inside a `GLib.timeout_add` of 1500 ms so the panel has time to finish populating before the clock is reparented. The pending timeout is cancelled in `disable()` to avoid a use-after-disable.

Diff against upstream `extension.js`:

```diff
+import GLib from 'gi://GLib';

 enable() {
-    if ( Main.sessionMode.panel.center.indexOf('dateMenu') == -1 ) {
-        return;
-    }
-    let centerBox = Main.panel._centerBox;
-    let rightBox = Main.panel._rightBox;
-    let dateMenu = Main.panel.statusArea['dateMenu'];
-    let children = centerBox.get_children();
-    if ( children.indexOf(dateMenu.container) != -1 ) {
-        centerBox.remove_child(dateMenu.container);
-        children = rightBox.get_children();
-        rightBox.insert_child_at_index(dateMenu.container, children.length-1);
-    }
+    if ( Main.sessionMode.panel.center.indexOf('dateMenu') == -1 ) { return; }
+    this._timeoutId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 1500, () => {
+        let centerBox = Main.panel._centerBox;
+        let rightBox = Main.panel._rightBox;
+        let dateMenu = Main.panel.statusArea['dateMenu'];
+        let children = centerBox.get_children();
+        if ( children.indexOf(dateMenu.container) != -1 ) {
+            centerBox.remove_child(dateMenu.container);
+            children = rightBox.get_children();
+            rightBox.insert_child_at_index(dateMenu.container, children.length-1);
+        }
+        this._timeoutId = null;
+        return GLib.SOURCE_REMOVE;
+    });
 }

 disable() {
+    if ( this._timeoutId ) { GLib.source_remove(this._timeoutId); this._timeoutId = null; }
     ...
 }
```

If 1500 ms still isn't enough on slow hardware, bump it to `3000`.

## Install

Back up the original and drop the patched file in place:

```bash
cp ~/.local/share/gnome-shell/extensions/Move_Clock@rmy.pobox.com/extension.js{,.bak} && curl -fsSL https://raw.githubusercontent.com/pdelteil/frippery-move-clock-fix/main/extension.js -o ~/.local/share/gnome-shell/extensions/Move_Clock@rmy.pobox.com/extension.js
```

Then log out and back in (Wayland can't restart the shell live).

## Revert

```bash
mv ~/.local/share/gnome-shell/extensions/Move_Clock@rmy.pobox.com/extension.js{.bak,}
```

## Tested on

- Ubuntu 24.04, GNOME Shell 46, Wayland

## Credits

Original extension by R. M. Yorston — https://frippery.org/extensions/

This is a community patch, not an official release. The fix has been emailed to the author; this repo is a mirror for anyone hitting the same bug while a proper upstream release is pending.

## Keywords

gnome shell extension, frippery move clock, clock centred on login, clock not moving, gnome 46, ubuntu 24.04, dateMenu, panel race condition, gnome-shell-extension-frippery-move-clock
