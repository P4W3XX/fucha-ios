// Rysuje obrazki na mapę: ikonki miejsc z symbolami SF, pinezki zadań i celownik. Kształty i kolory są takie jak na stronie. Użycie: swift scripts/images.swift
import AppKit

let scale: CGFloat = 3
func color(_ hex: Int) -> NSColor { NSColor(srgbRed: CGFloat(hex >> 16) / 255, green: CGFloat(hex >> 8 & 255) / 255, blue: CGFloat(hex & 255) / 255, alpha: 1) }
func save(_ file: String, _ width: CGFloat, _ height: CGFloat, draw: () -> Void) {
  let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: Int(width * scale), pixelsHigh: Int(height * scale), bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
  rep.size = NSSize(width: width, height: height)
  NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
  draw()
  try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: "assets/\(file)@3x.png"))
}
func svg(_ shapes: String, _ width: CGFloat, _ height: CGFloat) {
  let image = NSImage(data: Data("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 \(width) \(height)' width='\(width)' height='\(height)' fill='none' stroke-linejoin='round'>\(shapes)</svg>".utf8))!
  image.draw(in: NSRect(x: 0, y: 0, width: width, height: height))
}

let dark = "#1b1a24"
let tile = "M8 2H22A6 6 0 0 1 28 8V22A6 6 0 0 1 22 28H19L15 33L11 28H8A6 6 0 0 1 2 22V8A6 6 0 0 1 8 2Z"
let disc = "M15 33L10.5 27.2A13 13 0 1 1 19.5 27.2Z"
let octagon = "M10 2H20L28 10V20L20 28H19L15 33L11 28H10L2 20V10Z"
// Bez kształtu = sam kolorowy znak z konturem.
let looks: [(Int, String?, [String])] = [
  (0xffb3c1, tile, ["jacket.fill", "shoe.fill", "gift.fill", "bag.fill", "eyeglasses", "iphone", "camera.macro"]),
  (0x7fd6ff, tile, ["cart.fill", "fork.knife", "takeoutbag.and.cup.and.straw.fill", "cup.and.saucer.fill", "birthday.cake.fill"]),
  (0xc39bff, tile, ["wineglass.fill", "mug.fill", "theatermasks.fill"]),
  (0x53f5dc, tile, ["bed.double.fill", "car.fill", "fuelpump.fill"]),
  (0xffd14f, octagon, ["star.fill", "building.columns.fill"]),
  (0xa5b4ff, disc, ["dumbbell.fill", "shield.fill"]),
  (0xff7f8e, disc, ["cross.fill", "pills.fill"]),
  (0xffab5e, tile, ["graduationcap.fill", "book.fill", "envelope.fill"]),
  (0x6fe58b, tile, ["banknote.fill"]),
  (0x53f5dc, nil, ["tram.fill", "bus.fill", "parkingsign", "bicycle"]),
  (0x6fe58b, nil, ["tree.fill"]),
  (0xa5b4ff, nil, ["pawprint.fill"]),
  (0xffb3c1, nil, ["scissors"]),
  (0xffffff, nil, ["building.2.fill", "mappin"]),
]
for (look, outline, names) in looks {
  for name in names {
    save("poi/\(name)", 30, 35) {
      func symbol(_ ink: NSColor, dx: CGFloat = 0, dy: CGFloat = 0) {
        let config = NSImage.SymbolConfiguration(pointSize: 40, weight: .bold).applying(.init(paletteColors: [ink]))
        guard let image = NSImage(systemSymbolName: name, accessibilityDescription: nil)?.withSymbolConfiguration(config) else { fatalError("Nie ma symbolu \(name)") }
        let box: CGFloat = outline == nil ? 21 : 17, fit = box / max(image.size.width, image.size.height)
        let size = NSSize(width: image.size.width * fit, height: image.size.height * fit)
        // Znak bez kafelka stoi na dole obrazka, bo to dół wskazuje miejsce.
        image.draw(in: NSRect(x: 15 - size.width / 2 + dx, y: (outline == nil ? 3 : 20 - size.height / 2) + dy, width: size.width, height: size.height))
      }
      if let outline {
        svg("<path d='\(outline)' stroke='\(dark)' stroke-width='3'/><path d='\(outline)' fill='#\(String(look, radix: 16))'/>", 30, 35)
        symbol(color(0x1b1a24))
      } else {
        for step in 0..<24 { let turn = Double(step) * .pi / 12; symbol(color(0x1b1a24), dx: 2.2 * cos(turn), dy: 2.2 * sin(turn)) }
        symbol(color(look))
      }
    }
  }
}

// Pinezka ma 38 × 44, a wokół 2 punkty na kontur.
let pin = "M11 2H31A9 9 0 0 1 40 11V31A9 9 0 0 1 31 40H27L21 46L15 40H11A9 9 0 0 1 2 31V11A9 9 0 0 1 11 2Z"
save("pin", 42, 48) { svg("<path d='\(pin)' fill='#232129' stroke='#0e0d13' stroke-width='2.5'/>", 42, 48) }
save("pin-big", 42, 48) { svg("<path d='\(pin)' fill='#f584ae' stroke='#1b1a24' stroke-width='2.5'/>", 42, 48) }

let arc = "<path d='M19.6 6.4A31 31 0 0 1 48.4 6.4' stroke='#26272f' stroke-width='6.5'/><path d='M21.2 7.5A30 30 0 0 1 46.8 7.5' stroke='#fff' stroke-width='4'/>"
save("ring", 68, 68) { svg([0, 90, 180, 270].map { "<g transform='rotate(\($0) 34 34)'>\(arc)</g>" }.joined(), 68, 68) }
