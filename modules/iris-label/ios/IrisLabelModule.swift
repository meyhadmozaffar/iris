import ExpoModulesCore
import Foundation
import ImageIO
import Vision

public class IrisLabelModule: Module {
  public func definition() -> ModuleDefinition {
    Name("IrisLabel")

    AsyncFunction("readLabel") { (uri: String) throws -> [String] in
      guard let url = URL(string: uri), url.isFileURL else { throw URLError(.badURL) }
      // Only consume the disposable camera capture in the app's cache.
      let files = FileManager.default
      let cache = try files.url(for: .cachesDirectory, in: .userDomainMask, appropriateFor: nil, create: false)
      guard url.resolvingSymlinksInPath().path.hasPrefix(cache.resolvingSymlinksInPath().path + "/"),
            try url.resourceValues(forKeys: [.isRegularFileKey]).isRegularFile == true else {
        throw URLError(.noPermissionsToReadFile)
      }
      defer { try? files.removeItem(at: url) }
      let options: [CFString: Any] = [
        kCGImageSourceCreateThumbnailFromImageAlways: true,
        kCGImageSourceCreateThumbnailWithTransform: true,
        kCGImageSourceThumbnailMaxPixelSize: 2048
      ]
      guard let source = CGImageSourceCreateWithURL(url as CFURL, nil),
            let image = CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary)
      else { throw URLError(.cannotDecodeContentData) }

      let request = VNRecognizeTextRequest()
      request.recognitionLevel = .accurate
      request.usesLanguageCorrection = false
      try VNImageRequestHandler(cgImage: image, options: [:]).perform([request])
      return (request.results ?? []).sorted { $0.boundingBox.midY > $1.boundingBox.midY }
        .compactMap { $0.topCandidates(1).first?.string }
    }
  }
}
