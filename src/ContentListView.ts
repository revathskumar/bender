import Adw from "@girs/adw-1";
import Gio from "gi://Gio";
import Gtk from "gi://Gtk?version=4.0";
import GObject from "gi://GObject";
import Gdk from "gi://Gdk?version=4.0";
import Pango from "gi://Pango?version=1.0";

import type { IListElem } from "./ListElem.js";
import type { ISearchFilter } from "./SearchFilter.js";

import { ListElem } from "./ListElem.js";


export class ListView extends Gtk.ListView {
  store: Gio.ListStore<IListElem>;
  selection: Gtk.SingleSelection<IListElem>;
  #keyController: Gtk.EventControllerKey;
  #widgetMap: WeakMap<Gtk.Widget, { content: Gtk.Label; shortcut: Adw.ShortcutLabel }>;

  constructor(
    config: Partial<Gtk.ListView.ConstructorProps> = {},
    searchFilter: ISearchFilter,
  ) {
    super(config);

    this.#widgetMap = new WeakMap();

    this.factory = new Gtk.SignalListItemFactory();
    this.set_factory(this.factory);

    this.factory.connect("setup", this.factorySetup.bind(this));
    this.factory.connect("bind", this.factoryBind.bind(this));

    this.store = new Gio.ListStore({ item_type: ListElem.$gtype });

    const filterModel = new Gtk.FilterListModel<IListElem>({
      model: this.store,
      filter: searchFilter,
      incremental: true,
    });

    this.selection = new Gtk.SingleSelection<IListElem>({
      model: filterModel,
      autoselect: true,
    });

    this.set_valign(Gtk.Align.FILL);
    this.set_halign(Gtk.Align.FILL);

    this.set_model(this.selection);

    // Create a Key Event Controller for the window
    this.#keyController = new Gtk.EventControllerKey();
    this.add_controller(this.#keyController);
  }

  addItems<T = { name: string }>(contentArray: T[] = []) {
    for (let index = 0; index < contentArray.length; index++) {
      const element = contentArray[index];
      this.add(new ListElem(element));
    }
  }

  /**
   * add element to the data model
   * @param elem
   */
  add(elem: IListElem) {
    (this.store as Gio.ListStore)?.append(elem);
  }

  /**
   * Gtk.SignalListItemFactory::setup signal callback (overloaded from parent class)
   * Handles the creation widgets to put in the ListView
   */
  factorySetup(source: Gtk.ListItemFactory, item: Gtk.ListItem) {
    const box = new Gtk.Box({ orientation: Gtk.Orientation.HORIZONTAL });

    item.set_child(box);

    const label = new Gtk.Label({
      xalign: 0,
      halign: Gtk.Align.START,
      hexpand: true,
      ellipsize: Pango.EllipsizeMode.END,
      singleLineMode: true,
      marginStart: 10,
      maxWidthChars: 100,
      wrap: false,
    });

    const shortcut = new Adw.ShortcutLabel();
    shortcut.set_halign(Gtk.Align.END);
    shortcut.set_margin_end(10);

    this.#widgetMap.set(box, { content: label, shortcut });

    box.append(label);
    box.append(shortcut);
  }

  /**
   * Gtk.SignalListItemFactory::bind signal callback (overloaded from parent class)
   * Handles adding data for the model to the widgets created in setup
   * @param widget
   * @param item
   */
  factoryBind(widget: Gtk.ListView, item: Gtk.ListItem) {
    // get the Gtk.Box stored in the ListItem
    const box = item.get_child() as Gtk.Box;
    // get the model item, connected to current ListItem
    const data = item.get_item() as IListElem;
    const index = item.get_position();

    const widgetMap = this.#widgetMap.get(box);
    if (!widgetMap) {
      console.debug("no WeakMap");
      return;
    }

    const { content, shortcut } = widgetMap;

    if (index < 9) {
      shortcut.set_accelerator(`<Control>${index + 1}`)
    } else if (index === 9) {

      shortcut.set_accelerator(`<Control>0`)
    }

    content?.set_text(data.label || data.name || "");
    content?.set_tooltip_text(data.name || "");

    item.set_child(box);
  }

  activateItem(index: number) {
    console.debug('ContentListView : activateItem ', index);
    const item = this.getItem(index);

    console.debug('ContentListView : activateItem ', item);
    if (item) {
      this.emit('activate', [index]);
      return item;
    }
    return null;
  }

  getSelectedItem(): IListElem | null {
    console.debug('ContentListView : getSelectedItem : ', this.selection.selected);
    return this.selection.get_selected_item();
  }

  getItem(index: number) {
    return this.selection.get_item(index);
  }

  getSelectedContent(): string {
    return this.getSelectedItem()?.name || "";
  }

  getContent(index: number) {
    return this.getItem(index)?.name || "";
  }

  setNotifyPendingCallback(callback: (count: number, pending: number) => void) {
    // with incremental filtering, if we listen to `items-changed` or `notify:n-items`
    // on filter model, the event will trigger before the whole filtering is over
    // and in pending state the count will be zero.
    // this leads to flickering of Empty state.
    // To avoid this flickering and making sure there is no pending items we
    // listen to `notify:pending` and get the count of pending list as well before
    // we set the empty state.
    this.selection.get_model()?.connect(
      "notify::pending",
      this.#handleItemsChanged.bind(this, callback),
    );
  }

  // Why not use "selection-changed" event?
  // This is triggered when selection is changed from one to another
  // so the position number we receive will be the one from it changed, not the new selection.
  // It won't get triggered when listview get focused.
  setSelectedItemCallback(callback: (source: Gtk.SingleSelection<IListElem>, pspec: GObject.ParamSpec) => void) {
    this.selection.connect(
      "notify::selected-item",
      callback.bind(this),
    );
  }

  setHandleKeyPress(callback: () => void) {
    this.#keyController.connect(
      "key-pressed",
      this.#handleKeyPress.bind(this, callback),
    );
  }

  #handleItemsChanged(callback: (count: number, pending: number) => void) {
    const count = this.selection.get_n_items();
    const pending = (this.selection.get_model() as Gtk.FilterListModel<IListElem> | null)?.get_pending();
    console.debug(
      "🚀 ~ file: ContentListView.ts:135 ~ handleItemsChanged ~ count:",
      count, pending, this.selection?.selected
    );
    if (typeof callback === "function" && count !== undefined && pending === 0) {
      callback(count, pending);
    }
  }

  #handleKeyPress(
    callback: () => void,
    _controller: Gtk.EventControllerKey,
    keyval: number,
  ) {
    console.debug("🚀 ~ file: ContentListView.ts:58 ~ keyval:", keyval);
    console.debug("🚀 ~ file: ContentListView.ts:58 ~ Gdk.KEY_space:", Gdk.KEY_space);
    const item = this.getItem(0)

    if (keyval === Gdk.KEY_Right && typeof callback === "function" && item !== null) {
      callback();
      return true;
    }
    if (keyval === Gdk.KEY_space && typeof callback === "function" && item !== null) {
      console.debug("🚀 ~ file: ContentListView.ts:58 ~ keyval:", keyval);
      callback();
      return true;
    }
    return false;
  }
}

export const ContentListView = GObject.registerClass(
  {
    GTypeName: "ListViewBase",
    Implements: [Gio.ListModel],
  },
  ListView,
);
