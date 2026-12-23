Pod::Spec.new do |s|
  s.name           = 'Near'
  s.version        = '1.0.0'
  s.summary        = 'Powiadomienie po wejściu w okolicę'
  s.author         = 'Grand Favor'
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.swift'
end
