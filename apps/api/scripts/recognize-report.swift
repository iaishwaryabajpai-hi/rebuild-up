import Foundation
import PDFKit
import Vision
import AppKit

func recognize(_ image: CGImage) throws -> String {
    let request = VNRecognizeTextRequest()
    request.recognitionLevel = .accurate
    request.usesLanguageCorrection = false
    try VNImageRequestHandler(cgImage: image).perform([request])
    return (request.results ?? []).compactMap { $0.topCandidates(1).first?.string }.joined(separator: "\n")
}

let url = URL(fileURLWithPath: CommandLine.arguments[1])
if url.pathExtension == "pdf", let document = PDFDocument(url: url) {
    guard document.pageCount <= 20, !document.isLocked else { exit(2) }
    for index in 0..<document.pageCount {
        guard let page = document.page(at: index) else { exit(2) }
        if let text = page.string, !text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
            print(text)
        } else {
            let thumbnail = page.thumbnail(of: NSSize(width: 1800, height: 2400), for: .mediaBox)
            guard let image = thumbnail.cgImage(forProposedRect:nil, context:nil, hints:nil) else { exit(2) }
            print(try recognize(image))
        }
    }
} else {
    guard let image = NSImage(contentsOf:url)?.cgImage(forProposedRect:nil, context:nil, hints:nil) else { exit(2) }
    print(try recognize(image))
}
