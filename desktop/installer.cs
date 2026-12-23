using System;
using System.IO;
using System.IO.Compression;
using System.Diagnostics;
using System.Windows.Forms;
using System.Reflection;

class AetherInstaller {
  [STAThread]
  static void Main() {
    Application.EnableVisualStyles();
    string destination = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", "Aether Weather");
    if (MessageBox.Show("Установить Aether Weather?\n\nПапка: " + destination, "Aether Weather", MessageBoxButtons.OKCancel, MessageBoxIcon.Information) != DialogResult.OK) return;
    try {
      Directory.CreateDirectory(destination);
      using (Stream stream = Assembly.GetExecutingAssembly().GetManifestResourceStream("app.zip"))
      using (ZipArchive archive = new ZipArchive(stream, ZipArchiveMode.Read)) {
        foreach (ZipArchiveEntry entry in archive.Entries) {
          string file = Path.GetFullPath(Path.Combine(destination, entry.FullName));
          if (!file.StartsWith(destination + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase)) throw new InvalidDataException();
          if (entry.FullName.EndsWith("/")) { Directory.CreateDirectory(file); continue; }
          Directory.CreateDirectory(Path.GetDirectoryName(file));
          using (Stream input = entry.Open()) using (FileStream output = File.Create(file)) input.CopyTo(output);
        }
      }
      string exe = Path.Combine(destination, "Aether Weather.exe");
      Type shellType = Type.GetTypeFromProgID("WScript.Shell");
      object shell = Activator.CreateInstance(shellType);
      string menu = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), "Aether Weather.lnk");
      object shortcut = shellType.InvokeMember("CreateShortcut", BindingFlags.InvokeMethod, null, shell, new object[] { menu });
      Type shortcutType = shortcut.GetType();
      shortcutType.InvokeMember("TargetPath", BindingFlags.SetProperty, null, shortcut, new object[] { exe });
      shortcutType.InvokeMember("WorkingDirectory", BindingFlags.SetProperty, null, shortcut, new object[] { destination });
      shortcutType.InvokeMember("Save", BindingFlags.InvokeMethod, null, shortcut, null);
      if (MessageBox.Show("Установка завершена. Открыть приложение?", "Aether Weather", MessageBoxButtons.YesNo, MessageBoxIcon.Information) == DialogResult.Yes) Process.Start(exe);
    } catch (Exception error) {
      MessageBox.Show("Не удалось завершить установку. Закройте Aether Weather и попробуйте снова.\n\n" + error.Message, "Aether Weather", MessageBoxButtons.OK, MessageBoxIcon.Error);
    }
  }
}
