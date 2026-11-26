import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AndroidLogo, AppleLogo, AppWindow, BrowserIcon, DownloadSimple, LinuxLogo, WindowsLogo, type Icon } from "@phosphor-icons/react";
import { api, isDesktop } from "../lib/api";
import { PageHead, Skeleton } from "../components/ui";

const icons: Record<string, Icon> = {
  windows: WindowsLogo,
  macos: AppleLogo,
  linux: LinuxLogo,
  android: AndroidLogo,
  ios: AppleLogo,
  chrome: BrowserIcon,
  firefox: BrowserIcon,
};

interface BIPEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: string }>;
}

function useInstallPrompt() {
  const [evt, setEvt] = useState<BIPEvent | null>(null);
  const [installed, setInstalled] = useState(() => window.matchMedia("(display-mode: standalone)").matches);
  useEffect(() => {
    const h = (e: Event) => {
      e.preventDefault();
      setEvt(e as BIPEvent);
    };
    const done = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", h);
    window.addEventListener("appinstalled", done);
    return () => {
      window.removeEventListener("beforeinstallprompt", h);
      window.removeEventListener("appinstalled", done);
    };
  }, []);
  return { evt, installed };
}

const groups = [
  { title: "Desktop", ids: ["windows", "linux"] },
  { title: "Phone", ids: ["android"] },
  { title: "Browser extension", ids: ["chrome", "firefox"] },
];

export default function DevicesPage() {
  const { data, isLoading } = useQuery({ queryKey: ["clients"], queryFn: api.clients });
  const { evt, installed } = useInstallPrompt();

  return (
    <>
      <PageHead title="Get the apps" sub="The same account and history work on every device. Checks always run on the server, never on the device." />

      <section className="panel panel-pad row" style={{ justifyContent: "space-between", marginBottom: 20 }}>
        <div className="row" style={{ gap: 14 }}>
          <AppWindow size={26} className="muted" />
          <div>
            <h2>Web app</h2>
            <p className="muted" style={{ fontSize: 13.5 }}>
              {isDesktop
                ? "You're using the desktop app."
                : installed
                  ? "Installed on this device."
                  : "Install it from the browser to get an app icon and share-to-scan on Android."}
            </p>
          </div>
        </div>
        {!isDesktop && !installed && (
          <button className="btn btn-primary" disabled={!evt} onClick={() => evt?.prompt()} title={evt ? undefined : "Use your browser menu: Install app, or Add to Home Screen"}>
            <DownloadSimple size={16} /> Install
          </button>
        )}
      </section>

      {isLoading ? (
        <Skeleton h={200} />
      ) : (
        <div className="stack" style={{ gap: 20 }}>
          {groups.map((g) => (
            <section className="panel" key={g.title}>
              <div className="panel-head">
                <h2>{g.title}</h2>
              </div>
              <table className="table">
                <tbody>
                  {data
                    ?.filter((c) => g.ids.includes(c.platform))
                    .map((c) => {
                      const I = icons[c.platform] ?? AppWindow;
                      return (
                        <tr key={c.platform}>
                          <td style={{ width: 36 }}>
                            <I size={20} className="muted" />
                          </td>
                          <td>
                            {c.label}
                            <div className="faint" style={{ fontSize: 12.5 }}>
                              {c.note}
                            </div>
                          </td>
                          <td style={{ textAlign: "right" }}>
                            {c.url ? (
                              <a className="btn btn-sm" href={c.url} target="_blank" rel="noreferrer">
                                <DownloadSimple size={14} /> Download
                              </a>
                            ) : (
                              <span className="faint" style={{ fontSize: 12.5 }}>
                                Not available yet
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </section>
          ))}
          <p className="muted" style={{ fontSize: 13 }}>
            FraudGuard can't read your inbox, and that's on purpose. Share a message to the app from Messages, or copy and paste it.
          </p>
        </div>
      )}
    </>
  );
}
