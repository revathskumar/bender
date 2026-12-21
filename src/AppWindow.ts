import Adw from "@girs/adw-1";
// import Gio from "gi://Gio";
import Gtk from "gi://Gtk?version=4.0";
import GObject from "gi://GObject";
// import GLib from "gi://GLib";
import Gdk from "gi://Gdk";

import { ContentListView, ListView } from "./ContentListView.js";
// import { ActionsListView, AListView } from "./ActionsListView.js";
// import { ActionsSidebar, IActions } from "./ActionsSidebar.js";
import { ISearchBar, SearchBar } from "./SearchBar.js";
import { ISearchFilter, SearchFilter } from "./SearchFilter.js";
import { Footer, IFooter } from "./Footer.js";
import Configuration from "./Configuration.js";
import OutputWriter from "./OutputWriter.js";
import replaceNonBreakingSpace from "./utils/replaceNonBreakingSpace.js";
import { ActionsPage, ActionsPageBase } from "./ActionsPage.js";
import { ContentPage, ContentPageBase } from "./ContentPage.js";
import TextTransformer from "./TextTransformer.js";

export class AppWindowBase extends Adw.ApplicationWindow {
  #configuration: Configuration;
  #navigationView: Adw.NavigationView;
  #outputWriter: OutputWriter;
  #textTransformer: TextTransformer;
  _banner: Adw.Banner;

  constructor(config: Partial<Adw.ApplicationWindow.ConstructorProps>) {
    const title = config?.title || "";
    super(config);

    // Removes title bar
    this.set_decorated(false);

    const container = new Gtk.Box({ orientation: Gtk.Orientation.VERTICAL });
    this._banner = new Adw.Banner({
      title: "Config Issue",
    });
    container.append(this._banner);

    this.#navigationView = new Adw.NavigationView({
      popOnEscape: true,
    });

    this.#configuration = new Configuration();
    this.#outputWriter = new OutputWriter();
    this.#textTransformer = new TextTransformer();

    const actionsPage = new ActionsPage({
      configuration: this.#configuration,
      outputWriter: this.#outputWriter,
      textTransformer: this.#textTransformer,
      title: "Actions",
      tag: "actions",
    });
    actionsPage.set_can_pop(true);

    const contentPage = new ContentPage({
      configuration: this.#configuration,
      outputWriter: this.#outputWriter,
      title: "Content",
      tag: "content",
    });
    this.#navigationView.add(contentPage);
    this.#navigationView.add(actionsPage);

    container.append(this.#navigationView)

    this.set_content(container);
    // this.set_content(this.#navigationView);

    // Create a Key Event Controller for the window
    const key_controller = new Gtk.EventControllerKey();
    this.add_controller(key_controller);

    key_controller.connect(
      "key-pressed",
      (controller, keyval, keycode, state) => {
        console.debug(
          `window key pressed : ${keyval}, ${keycode}, ${state}, ${Gdk.ModifierType.CONTROL_MASK}`,
        );
        if (state === Gdk.ModifierType.CONTROL_MASK) {
          let index = keyval - 49;
          if (index >= -1 && index <= 8) {
            if (index === -1) {
              index = 9;
            }
            const currentPage = this.#navigationView.get_visible_page() as ContentPageBase | null
            // if (currentPage?.get_tag() === "content") {
            console.log('CTRL + ', index, currentPage?.get_tag())
            const item = currentPage?.activateListItem(index);

            console.debug('CTRL + ', item);
            if (!item) {
              return;
            }
            // }

            this.close();
          }
          return true;
        }
        if (keyval == Gdk.KEY_slash) {
          console.debug("AppWindow : 47 (/) should focus to search");
          const currentPage = this.#navigationView.get_visible_page() as ContentPageBase | ActionsPageBase | null
          currentPage?.focusSearchBar();
          return true;
        }
        // if (!this.actionsSidebar?.get_child_revealed()) {
        // if (keyval === Gdk.KEY_Escape) {
        //   this.close(); // Close the window
        //   return true; // Indicate the event is handled
        // }
        //   if (keyval === Gdk.KEY_Down) {
        //     // hack to bring focus to listview when window is presented
        //     this.listView.grab_focus();
        //     return true;
        //   }
        // }
        // if (this.viewStack.get_visible_child_name() === "list") {
        //   if (keyval === Gdk.KEY_Escape) {
        //     this.close(); // Close the window
        //     return true; // Indicate the event is handled
        //   }
        //   if (keyval === Gdk.KEY_Down) {
        //     // hack to bring focus to listview when window is presented
        //     this.listView.grab_focus();
        //     return true;
        //   }
        // }
        // if (
        //   [Gdk.KEY_Left, Gdk.KEY_Escape].includes(keyval) &&
        //   this.actionsSidebar?.child_revealed
        // ) {
        //   this.actionsSidebar?.hide();
        //   this.viewStack.set_visible_child_name("list");
        //   console.debug("Gdk.KEY_Left, Gdk.KEY_Escape : stack visible child : ", this.viewStack.get_visible_child_name());

        //   this.listView.set_sensitive(true);
        //   return true;
        // }
        if (
          [Gdk.KEY_Left, Gdk.KEY_Escape].includes(keyval)
        ) {
          const currentPage = this.#navigationView.get_visible_page()
          console.debug("Gdk.KEY_Left, Gdk.KEY_Escape : stack visible child : ", currentPage?.get_tag());

          if (currentPage?.get_tag() === "content") {
            this.close();
          }
          // this.actionsSidebar?.hide();
          // this.viewStack.set_visible_child_name("list");

          // this.listView.set_sensitive(true);
          return true;
        }

        return false; // Let other handlers process the event if it's not Escape
      },
    );
  }

  get banner() {
    return this._banner;
  }
}

export const AppWindow = GObject.registerClass(
  {
    GTypeName: "AppWindow",
  },
  AppWindowBase,
);
