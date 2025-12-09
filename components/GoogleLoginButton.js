// components/GoogleLoginButton.js
import Constants from "expo-constants";
import * as WebBrowser from "expo-web-browser";
import { Alert, Image, Text, TouchableOpacity, View } from "react-native";

WebBrowser.maybeCompleteAuthSession();

export default function GoogleLoginButton() {

    const isExpoGo = Constants.appOwnership === "expo";

    // --- Fallback for Expo Go (current situation) ---
    if (isExpoGo) {
        const handlePress = () => {
            Alert.alert(
                "Google login not available here",
                "Google login will work in the real app (dev/release build). For now, please use email and password to log in while testing in Expo Go."
            );
        };

        return (
            <TouchableOpacity
                onPress={handlePress}
                style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    paddingVertical: 12,
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: "#e5e7eb",
                    backgroundColor: "white",
                    gap: 8,
                }}
            >
                <View
                    style={{
                        width: 20,
                        height: 20,
                        borderRadius: 4,
                        alignItems: "center",
                        justifyContent: "center",
                    }}
                >
                    <Image
                        source={require('../assets/images/google-icon.png')} // Update this path to your image location
                        style={{ width: 18, height: 18 }} // Adjust size as needed to fit within the View
                    />
                </View>
                <Text style={{ fontWeight: "600" }}>Continue with Google</Text>
                <Text
                    style={{
                        marginLeft: 6,
                        fontSize: 10,
                        color: "#9ca3af",
                    }}
                >
                    (available in real app)
                </Text>
            </TouchableOpacity>
        );
    }
}

//     // 👇 Use only the Web client ID (EXPO_PUBLIC_GOOGLE_EXPO_CLIENT_ID)
//     const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
//         clientId: process.env.EXPO_PUBLIC_GOOGLE_EXPO_CLIENT_ID
//             || "885027953801-c7f2e3fcmq39gmvrr57ql72j4mkmcbee.apps.googleusercontent.com",
//     },
//     {
//       // 👇 IMPORTANT: force use of Expo's HTTPS auth proxy
//       useProxy: true,
//     }
//   );

//     // 👇 ADD THIS
//     useEffect(() => {
//         if (request) {
//             console.log("Expo redirectUri:", request.redirectUri);
//         }
//     }, [request]);
//     // 👆 This will print the REAL redirect URI Expo is using


//     useEffect(() => {
//         const handleResponse = async () => {
//             if (!response) return;

//             console.log("Google response:", JSON.stringify(response, null, 2));

//             if (response.type === "success") {
//                 // useIdTokenAuthRequest → id_token is here
//                 const idToken = response.params?.id_token;
//                 console.log("Google idToken:", idToken?.slice(0, 40), "...");

//                 if (!idToken) {
//                     Alert.alert("Error", "Google did not return an id_token");
//                     return;
//                 }

//                 const result = await loginWithGoogle(idToken);
//                 if (!result.success) {
//                     Alert.alert("Login failed", result.message || "Unable to login with Google");
//                 }
//             } else if (response.type === "error") {
//                 console.log("Google login error response:", response);
//                 Alert.alert("Error", "Google login failed");
//             } else if (response.type === "dismiss") {
//                 console.log("Google login dismissed by user or system");
//                 // no backend call, no error
//             }
//         };

//         handleResponse();
//     }, [response]);

//     const disabled = !request;

//     return (
//         <TouchableOpacity
//             disabled={disabled}
//             onPress={() => {
//                 if (!request) return;
//                 promptAsync();
//             }}
//             style={{
//                 flexDirection: "row",
//                 alignItems: "center",
//                 justifyContent: "center",
//                 paddingVertical: 12,
//                 borderRadius: 10,
//                 borderWidth: 1,
//                 borderColor: theme.colors.border,
//                 backgroundColor: theme.colors.background,
//                 gap: 8,
//                 opacity: disabled ? 0.5 : 1,
//             }}
//         >
//             {!request ? (
//                 <ActivityIndicator />
//             ) : (
//                 <>
//                     <View
//                         style={{
//                             width: 20,
//                             height: 20,
//                             borderRadius: 4,
//                             alignItems: "center",
//                             justifyContent: "center",
//                         }}
//                     >
//                         {/* Replace the Text component with Image */}
//                         <Image
//                             source={require('../assets/images/google-icon.png')} // Update this path to your image location
//                             style={{ width: 18, height: 18 }} // Adjust size as needed to fit within the View
//                         />
//                     </View>
//                     <Text style={{ fontSize: 16, fontWeight: "800", color: theme.colors.text }}>Continue with Google</Text>
//                 </>
//             )}
//         </TouchableOpacity>
//     );
//   }
