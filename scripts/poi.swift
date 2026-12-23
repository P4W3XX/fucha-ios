// Rysuje ikonki miejsc na mapie: biały kafelek z dzióbkiem i symbol SF. Użycie: swift scripts/poi.swift
import AppKit

let names = ["jacket.fill", "fork.knife", "takeoutbag.and.cup.and.straw.fill", "cup.and.saucer.fill", "wineglass.fill", "mug.fill", "bed.double.fill", "cart.fill", "bag.fill",
  "scissors", "pills.fill", "cross.fill", "building.columns.fill", "banknote.fill", "tram.fill", "bus.fill", "book.fill", "graduationcap.fill", "envelope.fill", "birthday.cake.fill",
  "tree.fill", "theatermasks.fill", "parkingsign", "fuelpump.fill", "car.fill", "bicycle", "star.fill", "building.2.fill", "dumbbell.fill", "gift.fill", "camera.macro", "shoe.fill",
  "pawprint.fill", "eyeglasses", "iphone", "shield.fill", "mappin"]
let scale: CGFloat = 3, width: CGFloat = 30, height: CGFloat = 35 // czubek dzióbka stoi na dole obrazka
let ink = NSColor(srgbRed: 0.118, green: 0.118, blue: 0.173, alpha: 1), paper = NSColor(srgbRed: 0.97, green: 0.955, blue: 0.97, alpha: 1)

for name in names {
  let config = NSImage.SymbolConfiguration(pointSize: 15, weight: .bold).applying(.init(paletteColors: [ink]))
  guard let symbol = NSImage(systemSymbolName: name, accessibilityDescription: nil)?.withSymbolConfiguration(config) else { fatalError("Nie ma symbolu \(name)") }
  let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: Int(width * scale), pixelsHigh: Int(height * scale), bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
  rep.size = NSSize(width: width, height: height)
  NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
  let tile = NSBezierPath(roundedRect: NSRect(x: 2, y: height - 28, width: 26, height: 26), xRadius: 6, yRadius: 6)
  let tail = NSBezierPath()
  tail.move(to: NSPoint(x: 9.5, y: height - 28)); tail.line(to: NSPoint(x: 15, y: 1.8)); tail.line(to: NSPoint(x: 20.5, y: height - 28)); tail.close()
  ink.set()
  for path in [tile, tail] { path.lineWidth = 3; path.lineJoinStyle = .round; path.stroke() }
  paper.set()
  tile.fill(); tail.fill()
  let fit = min(1, 19 / symbol.size.width, 18 / symbol.size.height)
  let size = NSSize(width: symbol.size.width * fit, height: symbol.size.height * fit)
  symbol.draw(in: NSRect(x: 15 - size.width / 2, y: height - 15 - size.height / 2, width: size.width, height: size.height))
  try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: "assets/poi/\(name)@3x.png"))
}
