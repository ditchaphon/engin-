# Windows folder / file chooser for NREL Engine (started by server.js).
# Input in env: PK_KIND = folder | file, PK_TITLE, PK_START (folder to open in), PK_EXT (e.g. .exe)
# Output: the chosen path on stdout, nothing when cancelled.
# The window is owned by an invisible always-on-top window and pulled to the front,
# so it never opens hidden behind the browser.
Add-Type -AssemblyName System.Windows.Forms
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;

public static class NrelPick {
  [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] static extern bool BringWindowToTop(IntPtr h);
  [DllImport("user32.dll")] static extern void keybd_event(byte k, byte s, uint f, UIntPtr e);
  public static void Front(IntPtr h) {
    // a key event lets this process take the foreground (Windows blocks background windows otherwise)
    keybd_event(0x12, 0, 0, UIntPtr.Zero); keybd_event(0x12, 0, 2, UIntPtr.Zero);
    BringWindowToTop(h); SetForegroundWindow(h);
  }

  [ComImport, Guid("DC1C5A9C-E88A-4dde-A5A1-60F82A20AEF7")] class FileOpenDialogCo { }
  [ComImport, Guid("43826D1E-E718-42EE-BC55-A1E261C37BFE"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IShellItem {
    void BindToHandler(IntPtr pbc, ref Guid bhid, ref Guid riid, out IntPtr ppv);
    void GetParent(out IShellItem ppsi);
    void GetDisplayName(uint sigdn, [MarshalAs(UnmanagedType.LPWStr)] out string name);
    void GetAttributes(uint mask, out uint attrs);
    void Compare(IShellItem psi, uint hint, out int order);
  }
  [ComImport, Guid("42f85136-db7e-439c-85f1-e4075d135fc8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IFileDialog {
    [PreserveSig] int Show(IntPtr parent);
    void SetFileTypes(uint c, IntPtr specs);
    void SetFileTypeIndex(uint i);
    void GetFileTypeIndex(out uint i);
    void Advise(IntPtr sink, out uint cookie);
    void Unadvise(uint cookie);
    void SetOptions(uint fos);
    void GetOptions(out uint fos);
    void SetDefaultFolder(IShellItem psi);
    void SetFolder(IShellItem psi);
    void GetFolder(out IShellItem psi);
    void GetCurrentSelection(out IShellItem psi);
    void SetFileName([MarshalAs(UnmanagedType.LPWStr)] string name);
    void GetFileName([MarshalAs(UnmanagedType.LPWStr)] out string name);
    void SetTitle([MarshalAs(UnmanagedType.LPWStr)] string title);
    void SetOkButtonLabel([MarshalAs(UnmanagedType.LPWStr)] string text);
    void SetFileNameLabel([MarshalAs(UnmanagedType.LPWStr)] string text);
    void GetResult(out IShellItem psi);
  }
  [DllImport("shell32.dll", CharSet = CharSet.Unicode, PreserveSig = false)]
  static extern void SHCreateItemFromParsingName(string path, IntPtr pbc, ref Guid riid, out IShellItem item);

  // the current Windows folder picker (same look as File Explorer)
  public static string Folder(IntPtr owner, string title, string start) {
    IFileDialog d = (IFileDialog)new FileOpenDialogCo();
    uint o; d.GetOptions(out o); d.SetOptions(o | 0x20 | 0x40);   // pick folders, file system only
    if (!String.IsNullOrEmpty(title)) d.SetTitle(title);
    d.SetOkButtonLabel("Select folder");
    if (!String.IsNullOrEmpty(start) && System.IO.Directory.Exists(start)) {
      try { Guid g = new Guid("43826D1E-E718-42EE-BC55-A1E261C37BFE"); IShellItem f; SHCreateItemFromParsingName(start, IntPtr.Zero, ref g, out f); d.SetFolder(f); } catch { }
    }
    if (d.Show(owner) != 0) return "";
    IShellItem r; d.GetResult(out r); string p; r.GetDisplayName(0x80058000, out p); return p;
  }
}
"@

[Console]::OutputEncoding = [Text.Encoding]::UTF8
$own = New-Object System.Windows.Forms.Form -Property @{
  TopMost = $true; ShowInTaskbar = $false; FormBorderStyle = 'None'; Opacity = 0
  StartPosition = 'CenterScreen'; Size = New-Object System.Drawing.Size(1, 1)
}
$own.Show(); [NrelPick]::Front($own.Handle); [System.Windows.Forms.Application]::DoEvents()

$out = ''
if ($env:PK_KIND -eq 'file') {
  $d = New-Object System.Windows.Forms.OpenFileDialog
  $d.Title = $env:PK_TITLE; $d.CheckFileExists = $true
  if ($env:PK_EXT) { $e = $env:PK_EXT.TrimStart('.'); $d.Filter = "$($e.ToUpper()) files (*.$e)|*.$e|All files (*.*)|*.*" }
  if ($env:PK_START -and (Test-Path -LiteralPath $env:PK_START)) { $d.InitialDirectory = $env:PK_START }
  if ($d.ShowDialog($own) -eq 'OK') { $out = $d.FileName }
} else {
  $out = [NrelPick]::Folder($own.Handle, $env:PK_TITLE, $env:PK_START)
}
$own.Close()
[Console]::Out.Write($out)
