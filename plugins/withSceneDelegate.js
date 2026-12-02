// iOS 27 SDK refuses to launch apps that do not adopt the UIScene life cycle
// ("UIScene life cycle is required for apps built with this SDK"). Expo SDK 57's
// bare template still ships the old AppDelegate-only setup, but expo 57.x already
// includes ExpoAppSceneDelegate. This plugin applies the same change the SDK 58
// template makes: AppDelegate conforms to ExpoReactNativeFactoryProvider and no
// longer creates the window, a SceneDelegate starts React Native, and Info.plist
// declares UIApplicationSceneManifest. Remove once the project is on a template
// that already has it (SDK 58+).
const fs = require('fs');
const path = require('path');
const {
  withDangerousMod,
  withInfoPlist,
  withXcodeProject,
  IOSConfig,
} = require('expo/config-plugins');

const SCENE_DELEGATE = `internal import Expo

@objc(SceneDelegate)
class SceneDelegate: ExpoAppSceneDelegate {
  // Extension point for config plugins.
}
`;

function patchAppDelegate(src) {
  if (src.includes('ExpoReactNativeFactoryProvider')) return src;
  let out = src.replace(
    'class AppDelegate: ExpoAppDelegate {',
    'class AppDelegate: ExpoAppDelegate, ExpoReactNativeFactoryProvider {'
  );
  // Window creation + startReactNative move to the SceneDelegate.
  out = out.replace(
    /#if os\(iOS\) \|\| os\(tvOS\)\s*window = UIWindow\(frame: UIScreen\.main\.bounds\)[\s\S]*?#endif\s*/,
    '    // The window is created and React Native is started by `SceneDelegate` under the\n' +
      '    // scene-based life cycle (required by the iOS 27 SDK).\n    '
  );
  // Linking handlers are re-fed from scene events by ExpoAppSceneDelegate.
  out = out.replace(/\n  \/\/ Linking API[\s\S]*?(?=\nclass ReactNativeDelegate)/, '\n}\n');
  return out;
}

const withSceneDelegate = (config) => {
  config = withDangerousMod(config, [
    'ios',
    async (cfg) => {
      const name = IOSConfig.XcodeUtils.sanitizedName(cfg.modRequest.projectName);
      const dir = path.join(cfg.modRequest.platformProjectRoot, name);
      const appDelegatePath = path.join(dir, 'AppDelegate.swift');
      fs.writeFileSync(appDelegatePath, patchAppDelegate(fs.readFileSync(appDelegatePath, 'utf8')));
      fs.writeFileSync(path.join(dir, 'SceneDelegate.swift'), SCENE_DELEGATE);
      return cfg;
    },
  ]);

  config = withInfoPlist(config, (cfg) => {
    cfg.modResults.UIApplicationSceneManifest = {
      UIApplicationSupportsMultipleScenes: false,
      UISceneConfigurations: {
        UIWindowSceneSessionRoleApplication: [
          {
            UISceneConfigurationName: 'Default Configuration',
            UISceneDelegateClassName: '$(PRODUCT_MODULE_NAME).SceneDelegate',
          },
        ],
      },
    };
    return cfg;
  });

  config = withXcodeProject(config, (cfg) => {
    const name = IOSConfig.XcodeUtils.sanitizedName(cfg.modRequest.projectName);
    const project = cfg.modResults;
    const filepath = `${name}/SceneDelegate.swift`;
    if (!project.hasFile(filepath)) {
      IOSConfig.XcodeUtils.addBuildSourceFileToGroup({ filepath, groupName: name, project });
    }
    return cfg;
  });

  return config;
};

module.exports = withSceneDelegate;
