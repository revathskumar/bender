# Bender

> Bending Text

## Demo

![demo](/images/bender-1.4-dark.gif)

## Usage

```sh
greenclip print |  gjs -m "dist/main.js"
```

or

```sh
echo -e 'hello \n 123' |  gjs -m "dist/main.js"
```

## Configuration

Copy [config.yaml](/config.yaml) to `~/.config/bender/config.yaml` (`$XDG_CONFIG_HOME/bender/config.yaml`)

Available actions:

* replace "<search_val>" "<replace_val>"
* uppercase
* lowercase
* snakecase
* onlyAlphanum
* toHex
* reverse
* removeDiacritics
* extract "<regexp>"
  NOTES:
    * `'\'` in `\d`, `\s` extra should escaped like `\\s` or `\\d`
    * Regexp flags are not supported


Add new entry for `actions`

```yaml
  - label: remove space
    action: replace " " ""
```

use pipe(`|`) to use mulitple actions


```yaml
  - label: enum
    action: snakecase | uppercase
```

## Key bindings

* `ESC` - close the window (from content list)
* `ENTER` - Apply the focused action (print the output to stdout & close the window)
* `RIGHT ARROW` - Open the actions on selected item
* `ESC` - Close the actions page (from actions list)
* `/` - `slash` - Focus to search bar
* `any alphanumeric` - search & filter the list
* `UP/DOWN ARROWS` -
    * navigate through the list (when the actions sidebar is closed)
    * navigate through available actions (when actions sidebar is open with `RIGHT ARROW`)
* `CTRL+<1-9>` : On list view
  * print the item (based on position 1-9) to stdout

## Dev setup

### Install dependencies

* libgtk4
* libadwaita
* gjs - 1.90.2
* meson - 1.0.1

```sh
sudo apt install libgtk-4-1 libgtk-4-dev libadwaita-1-dev
```

```sh
npm i
npm run build
echo -e "Hello\nBender" | G_MESSAGES_DEBUG=all ./bin/bender
# use `GTK_DEBUG=interactive` to open the debugger
```

## Build & Install

### Dev build

```sh
npm run build
meson setup --prefix=***/path/to/bender/run/ builddir/
meson compile -C builddir/
meson install -C builddir/
echo -e "Hello\nBender" | ./run/bin/com.revathskumar.bender
```

```sh
npm run build
meson setup builddir
meson compile -C builddir
sudo meson install -C builddir
```

and run it by `echo -e "Hello\nBender" | com.revathskumar.bender`

### Using flatpak

```sh
flatpak install flathub org.gnome.Sdk//51
flatpak install flathub org.freedesktop.Sdk.Extension.node26
```

```sh
./flatpak-env.sh
npm run build
echo -e "Hello\nBender" | ./bin/dev
```


```sh
flatpak-builder --force-clean --user --install-deps-from=flathub --repo=repo --install builddir com.revathskumar.bender.yaml
echo -e "Hello\nBender" | flatpak run com.revathskumar.bender
```


```sh
# flatpak development/debug shell
flatpak-builder --run \
  --socket=wayland \
  --socket=fallback-x11 \
  --env=WAYLAND_DISPLAY="$WAYLAND_DISPLAY" \
  --env=XDG_SESSION_TYPE="$XDG_SESSION_TYPE" \
  builddir com.revathskumar.bender.yaml sh  
```

```sh
echo -e "Hello\nBender" | valgrind --leak-check=full --track-origins=yes --show-leak-kinds=all --log-file="valgrind.log" /app/bin/com.revathskumar.bender
```

### Flatpak Permission

```sh
flatpak override --user --filesystem=xdg-config/bender com.revathskumar.bender

flatpak override --user --show com.revathskumar.bender

# reset the permission
flatpak override --user --reset com.revathskumar.bender
```

## Credits

Inspired by [Rofi](https://github.com/davatorium/rofi)  
Based on [gjsify/example-gtk4](https://github.com/gjsify/example-gtk4) by Pascal Garber

## License

GPL-3.0
