import CoreLocation
import ExpoModulesCore
import UserNotifications

/// Cztery rzeczy, których nie ma w Expo.
public class NearModule: Module {
  private var extra = UIBackgroundTaskIdentifier.invalid
  private var night = false
  private var watching = false

  public func definition() -> ModuleDefinition {
    Name("Near")

    // iPhone usypia schowaną apkę od razu, a rzecz odhaczona tuż przed zablokowaniem telefonu ma jeszcze dotrzeć na serwer.
    // Ta prośba daje około 30 sekund, a w tym czasie dochodzą też nowości od znajomych.
    OnAppEntersBackground {
      self.rest()
      self.extra = UIApplication.shared.beginBackgroundTask { self.rest() }
    }
    OnAppEntersForeground { self.rest() }

    // Menu i okienka systemu mają być ciemne jak cała apka, więc okno jest ciemne na stałe, a motyw telefonu, za którym idzie mapa, zna już tylko scena.
    // shortcut: na iOS 16 zmianę motywu przy otwartej apce widać na mapie dopiero po powrocie do niej, do usunięcia razem z iOS 16
    Events("theme")
    Property("night") { self.night }
    OnCreate {
      // Bez tego iOS odkłada na dysk odpowiedzi serwera, a wtedy zadania, znajomi i logowanie zostają na telefonie także po wylogowaniu.
      // Czyszczenie musi być pierwsze, bo po wyłączeniu zapisu nie rusza już dysku.
      URLCache.shared.removeAllCachedResponses()
      URLCache.shared.diskCapacity = 0
      DispatchQueue.main.async { self.darken() }
    }
    OnAppBecomesActive { self.darken() }

    // Powiadomienie po wejściu w okolicę. Miejsca pilnuje sam iPhone, więc apka nie działa w tle
    // i wystarcza jej zgoda na lokalizację „podczas używania”.
    AsyncFunction("schedule") { (id: String, title: String, body: String, lng: Double, lat: Double, radius: Double) async throws in
      let content = UNMutableNotificationContent()
      content.title = title
      content.body = body
      content.sound = .default
      let region = CLCircularRegion(center: CLLocationCoordinate2D(latitude: lat, longitude: lng), radius: radius, identifier: id)
      region.notifyOnEntry = true
      region.notifyOnExit = false
      let trigger = UNLocationNotificationTrigger(region: region, repeats: true)
      try await UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: id, content: content, trigger: trigger))
    }
  }

  private func darken() {
    guard let scene = UIApplication.shared.connectedScenes.first as? UIWindowScene else { return }
    if #available(iOS 17, *), !watching {
      watching = true
      MainActor.assumeIsolated { _ = scene.registerForTraitChanges([UITraitUserInterfaceStyle.self]) { [weak self] (_: UIWindowScene, _) in self?.darken() } }
    }
    scene.windows.forEach { $0.overrideUserInterfaceStyle = .dark }
    night = scene.traitCollection.userInterfaceStyle == .dark
    sendEvent("theme")
  }

  private func rest() {
    if extra != .invalid { UIApplication.shared.endBackgroundTask(extra) }
    extra = .invalid
  }
}
