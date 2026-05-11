// Copyright (C) 2011-2024 R M Yorston
// Licence: GPLv2+
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as SessionMode from 'resource:///org/gnome/shell/ui/sessionMode.js';
import GLib from 'gi://GLib';
export default class FripperyMoveClock {
    enable() {
        if ( Main.sessionMode.panel.center.indexOf('dateMenu') == -1 ) { return; }
        this._timeoutId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 1500, () => {
            let centerBox = Main.panel._centerBox;
            let rightBox = Main.panel._rightBox;
            let dateMenu = Main.panel.statusArea['dateMenu'];
            let children = centerBox.get_children();
            if ( children.indexOf(dateMenu.container) != -1 ) {
                centerBox.remove_child(dateMenu.container);
                children = rightBox.get_children();
                rightBox.insert_child_at_index(dateMenu.container, children.length-1);
            }
            this._timeoutId = null;
            return GLib.SOURCE_REMOVE;
        });
    }
    disable() {
        if ( this._timeoutId ) { GLib.source_remove(this._timeoutId); this._timeoutId = null; }
        if ( Main.sessionMode.panel.center.indexOf('dateMenu') == -1 ) { return; }
        let centerBox = Main.panel._centerBox;
        let rightBox = Main.panel._rightBox;
        let dateMenu = Main.panel.statusArea['dateMenu'];
        let children = rightBox.get_children();
        if ( children.indexOf(dateMenu.container) != -1 ) {
            rightBox.remove_child(dateMenu.container);
            centerBox.add_child(dateMenu.container);
        }
    }
}
