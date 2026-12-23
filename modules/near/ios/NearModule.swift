import CoreLocation
import ExpoModulesCore
import UserNotifications

/// Powiadomienie po wejściu w okolicę. expo-notifications tego nie ma, a iPhone pilnuje miejsca sam,
/// więc apka nie działa w tle i wystarcza jej zgoda na lokalizację „podczas używania”.
public class NearModule: Module {
  public func definition() -> ModuleDefinition {
    Name("Near")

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
}
