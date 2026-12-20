import Gio from "gi://Gio";
import Gtk from "gi://Gtk?version=4.0";
// import Gdk from "gi://Gdk";
import Adw from "gi://Adw?version=1";
import GObject from "gi://GObject";

// import { Window as MainWindow } from "./MainWindow.js";
import { AppWindow } from "./AppWindow.js";

class _Application extends Adw.Application {
  constructor(
    constructProperties = {
      application_id: "com.revathskumar.bender",
      flags: Gio.ApplicationFlags.FLAGS_NONE,
    },
  ) {
    super(constructProperties);
    this.set_resource_base_path(`${this.get_resource_base_path()}/js`)
  }

  override vfunc_activate() {
    super.vfunc_activate();

    // const sm = this.get_style_manager();
    const sm = Adw.StyleManager.get_default();
    // const sm = this.get_style_context();
    console.debug('dark? ' + sm.dark);                           // boolean: effective dark appearance
    console.debug('color-scheme: ' + sm.color_scheme);          // enum value
    console.debug('high-contrast? ' + sm.high_contrast);        // boolean
    console.debug('accent RGBA: ' + sm.accent_color_rgba.to_string());
    console.debug('Font name: ' + sm.get_document_font_name());

    // const display = sm.get_display() // or window.get_display()
    const display = sm.display; // or window.get_display()
    // const display = Adw.StyleManager.get_for_display(sm.display);
    // const display = Gdk.Display.get_default(); // or window.get_display()
    if (display) {

      console.debug('got display');
      const settings = Gtk.Settings.get_for_display(display);
      let gtkTheme = settings.gtk_theme_name; // use .get_property('gtk-theme-name') if needed
      console.debug('gtk-theme-name: ' + gtkTheme);
    } else {
      console.debug('no display');
    }

    // if (Gio.resources_get_info("/com/revathskumar/bender/js/style.css", Gio.ResourceLookupFlags.NONE)) {
    //   console.debug('style exists');
    // }

    // console.debug('this.get_resource_base_path() : ', this.get_resource_base_path());
    // this.set_resource_base_path(`${this.get_resource_base_path()}/js`)

    // console.debug('this.get_resource_base_path() : ', this.get_resource_base_path());
    // if (Gio.resources_get_resource('/com/your/app/style.css')) {
    //   log('resource exists');
    // }

    let win = this.active_window;
    if (!win) {
      // win = new MainWindow({
      //   title: "Bender",
      //   default_width: 800,
      //   default_height: 800,
      //   application: this,
      // });
      win = new AppWindow({
        title: "Bender",
        default_width: 800,
        default_height: 800,
        application: this,
      });
    }

    win.present();
  }
}

/** Main Application class */
const Application = GObject.registerClass(
  {
    GTypeName: "Application",
  },
  _Application,
);

/** Run the main application */
export const main = () => {
  console.debug("Adw.VERSION_S : ", Adw.VERSION_S);
  // Adw.init();
  // The proper way to run a Gtk.Application or Gio.Application is take ARGV and
  // prepend the program name to it, and pass that to run()
  const app = new Application();
  // app.run([System.programInvocationName, ...ARGV]);
  app.run([imports.system.programInvocationName].concat(ARGV));
};
export default main;
