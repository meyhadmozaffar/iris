Pod::Spec.new do |s|
  s.name = 'IrisLabel'
  s.version = '1.0.0'
  s.summary = 'On-device wall label recognition for Iris'
  s.author = 'Meyhad Mozaffar'
  s.license = 'Proprietary'
  s.homepage = 'https://github.com/meyhadmozaffar/iris'
  s.source = { :git => s.homepage + '.git' }
  s.platform = :ios, '16.4'
  s.swift_version = '5.9'
  s.static_framework = true
  s.source_files = '**/*.swift'
  s.frameworks = 'Vision', 'ImageIO'
  s.dependency 'ExpoModulesCore'
end
