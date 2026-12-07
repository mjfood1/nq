#!/data/data/com.termux/files/usr/bin/bash
#
# Genera los iconos de la APK y de la PWA a partir de un PNG cuadrado.
#
# Uso:
#   bash scripts/update-icons.sh /ruta/icono-1024.png
#   bash scripts/update-icons.sh /ruta/icono-1024.png /ruta/logo-transparente.png
#
# El segundo argumento es opcional y se usa solo para el icono adaptativo
# de Android (foreground). Debe ser un PNG con transparencia y el logo centrado.
set -euo pipefail

ARG_COUNT=$#
SRC="${1:-}"
FOREGROUND="${2:-$SRC}"

# Con un solo argumento el mismo icono se usa a sangre completa para el
# icono adaptativo. Con dos, el segundo se centra con margen de seguridad.
if [ "$ARG_COUNT" -ge 2 ]; then
    FULL_BLEED=0
else
    FULL_BLEED=1
fi

if [ -z "$SRC" ] || [ ! -f "$SRC" ]; then
    echo "Uso: bash scripts/update-icons.sh /ruta/icono-1024.png [logo-foreground.png]"
    exit 1
fi

if [ ! -f "$FOREGROUND" ]; then
    echo "No existe el archivo foreground: $FOREGROUND"
    exit 1
fi

if command -v magick >/dev/null 2>&1; then
    IMAGEMAGICK="magick"
elif command -v convert >/dev/null 2>&1; then
    IMAGEMAGICK="convert"
else
    echo "Falta ImageMagick. Instala con: pkg install imagemagick"
    exit 1
fi

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
RES="$ROOT/android/app/src/main/res"
PWA="$ROOT/frontend/public/assets/icons"

if [ ! -d "$RES" ]; then
    echo "No existe android/app/src/main/res."
    echo "Ejecuta primero: npx cap add android"
    exit 1
fi

mkdir -p "$PWA"

W="$("$IMAGEMAGICK" identify -format '%w' "$SRC")"
H="$("$IMAGEMAGICK" identify -format '%h' "$SRC")"
if [ "$W" -ne "$H" ]; then
    echo "El icono debe ser cuadrado. Recibido: ${W}x${H}"
    exit 1
fi

make_legacy() {
    local density="$1"
    local size="$2"
    local dir="$RES/mipmap-$density"

    mkdir -p "$dir"
    "$IMAGEMAGICK" "$SRC" \
        -resize "${size}x${size}^" \
        -gravity center \
        -extent "${size}x${size}" \
        "$dir/ic_launcher.png"

    cp "$dir/ic_launcher.png" "$dir/ic_launcher_round.png"
}

make_foreground() {
    local density="$1"
    local size="$2"
    local dir="$RES/mipmap-$density"

    mkdir -p "$dir"

    if [ "$FULL_BLEED" -eq 1 ]; then
        # El icono ya trae su propio fondo: se usa a sangre completa.
        "$IMAGEMAGICK" "$FOREGROUND" \
            -resize "${size}x${size}" \
            -background none \
            -gravity center \
            -extent "${size}x${size}" \
            "$dir/ic_launcher_foreground.png"
    else
        # Logo con transparencia: se centra con margen de seguridad.
        local inner=$((size * 2 / 3))
        "$IMAGEMAGICK" "$FOREGROUND" \
            -resize "${inner}x${inner}" \
            -background none \
            -gravity center \
            -extent "${size}x${size}" \
            "$dir/ic_launcher_foreground.png"
    fi
}

make_legacy "mdpi" 48
make_legacy "hdpi" 72
make_legacy "xhdpi" 96
make_legacy "xxhdpi" 144
make_legacy "xxxhdpi" 192

make_foreground "mdpi" 108
make_foreground "hdpi" 162
make_foreground "xhdpi" 216
make_foreground "xxhdpi" 324
make_foreground "xxxhdpi" 432

"$IMAGEMAGICK" "$SRC" -resize 192x192 "$PWA/192.png"
"$IMAGEMAGICK" "$SRC" -resize 512x512 "$PWA/512.png"

echo "Iconos actualizados:"
echo "  - Android: $RES/mipmap-*"
echo "  - PWA:     $PWA/192.png y $PWA/512.png"
echo
echo "Siguiente paso:"
echo "  npm run cap:sync"
echo "  cd android && JAVA_HOME=\"\$PREFIX/lib/jvm/java-21-openjdk\" ANDROID_HOME=\"\$HOME/android-sdk\" ANDROID_SDK_ROOT=\"\$HOME/android-sdk\" ./gradlew :app:assembleDebug"
