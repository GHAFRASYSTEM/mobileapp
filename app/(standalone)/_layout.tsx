import { Stack } from "expo-router";

export default function StandaloneLayout() {
  return (
    <Stack>
      <Stack.Screen name="notifications" options={{ headerShown: false }} />
      <Stack.Screen
        name="housingDetail/[id]"
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="announcement/[id]"
        options={{ presentation: "modal", headerShown: false }}
      />
      <Stack.Screen
        name="frenchResource/[id]"
        options={{ presentation: "modal", headerShown: false }}
      />{" "}
      <Stack.Screen
        name="frenchLesson/[id]"
        options={{ presentation: "modal", headerShown: false }}
      />
      <Stack.Screen name="frenchResources/index" options={{ headerShown: false }} />
      <Stack.Screen
        name="frenchAI"
        options={{ presentation: "modal", headerShown: false }}
      />
       <Stack.Screen
        name="JobInternship/Jobdetailscreen"
        options={{ presentation: 'modal', headerShown: false }}
      /> 
        <Stack.Screen
        name="JobInternship/Summit"
        options={{ presentation: 'modal', headerShown: false }}
      />  
    </Stack>
  );
}
