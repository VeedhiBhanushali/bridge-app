// Script to clear AsyncStorage for debugging
const { exec } = require('child_process');

console.log('Attempting to reset AsyncStorage...');

// This approach uses React Native debugger commands to clear AsyncStorage
const command = process.platform === 'darwin' 
  ? "osascript -e 'tell application \"Expo Go\" to activate' -e 'tell application \"System Events\" to keystroke \"d\" using {command down, control down}' -e 'delay 1' -e 'tell application \"System Events\" to keystroke \"AsyncStorage.clear()\" & return'"
  : "echo 'This script only works on macOS. On other platforms, please use React Native Debugger to clear AsyncStorage manually.'";

exec(command, (error, stdout, stderr) => {
  if (error) {
    console.error(`Error executing command: ${error.message}`);
    return;
  }
  if (stderr) {
    console.error(`Command stderr: ${stderr}`);
    return;
  }
  console.log('AsyncStorage clear command sent to Expo Go.');
  console.log('Please check the Expo Go app to confirm the operation.');
  console.log('You may need to restart your app after clearing storage.');
}); 