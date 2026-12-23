import AppKit
// 사용: swift icon.swift 저장폴더. 로고를 48, 192, 512, 180 크기 PNG와 ICO로 만든다
let dir = CommandLine.arguments[1]
func png(_ n: Int, round: Bool) -> Data {
  let r = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: n, pixelsHigh: n, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
  NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: r); let c = NSGraphicsContext.current!.cgContext, k = CGFloat(n) / 28
  c.scaleBy(x: k, y: -k); c.translateBy(x: 0, y: -28)
  func col(_ h: Int) -> CGColor { CGColor(srgbRed: CGFloat(h >> 16) / 255, green: CGFloat(h >> 8 & 255) / 255, blue: CGFloat(h & 255) / 255, alpha: 1) }
  c.setFillColor(col(0x1c2742)); let b = CGRect(x: 0, y: 0, width: 28, height: 28); c.addPath(round ? CGPath(roundedRect: b, cornerWidth: 6, cornerHeight: 6, transform: nil) : CGPath(rect: b, transform: nil)); c.fillPath()
  c.setStrokeColor(col(0xffffff)); c.setLineWidth(2.6); c.setLineCap(.round); c.move(to: CGPoint(x: 8, y: 11)); c.addLine(to: CGPoint(x: 20, y: 11)); c.move(to: CGPoint(x: 8, y: 17)); c.addLine(to: CGPoint(x: 15, y: 17)); c.strokePath()
  c.setFillColor(col(0xff7a2e)); c.fillEllipse(in: CGRect(x: 17.5, y: 15, width: 4, height: 4)); NSGraphicsContext.current!.flushGraphics()
  return r.representation(using: .png, properties: [:])!
}
let p = png(48, round: true)
var ico = Data([0,0,1,0,1,0,48,48,0,0,1,0,32,0]); var n = UInt32(p.count).littleEndian, o = UInt32(22).littleEndian
ico.append(Data(bytes: &n, count: 4)); ico.append(Data(bytes: &o, count: 4)); ico.append(p)
try! ico.write(to: URL(fileURLWithPath: dir + "/favicon.ico")); try! png(192, round: true).write(to: URL(fileURLWithPath: dir + "/icon-192.png")); try! png(512, round: true).write(to: URL(fileURLWithPath: dir + "/icon-512.png")); try! png(180, round: false).write(to: URL(fileURLWithPath: dir + "/apple-touch-icon.png"))
