package expo.modules.irislabel

import android.net.Uri
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

class IrisLabelModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("IrisLabel")

    AsyncFunction("readLabel") { uri: String ->
      val context = requireNotNull(appContext.reactContext)
      val url = Uri.parse(uri)
      require(url.scheme == "file")
      val file = File(requireNotNull(url.path)).canonicalFile
      require(file.startsWith(context.cacheDir.canonicalFile) && file.isFile)
      try {
        val image = InputImage.fromFilePath(context, url)
        // Expo dispatches AsyncFunction on a worker thread.
        val recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
        try {
          Tasks.await(recognizer.process(image)).textBlocks
            .flatMap { it.lines }
            .sortedBy { it.boundingBox?.top }
            .map { it.text }
        } finally {
          recognizer.close()
        }
      } finally {
        file.delete()
      }
    }
  }
}
