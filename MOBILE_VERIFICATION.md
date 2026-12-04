# Phone beta verification · December 3, 2026

- 200 automated tests passed; production build passed. The existing large JavaScript bundle warning remains.
- Reviewed actual WebGL gameplay in a desktop browser at 390×844 and 844×390 with the explicit touch preview. Checked joystick movement, swipe look, biking, camera switching, menu, map selection and teleport to Alexander Library. Teleport displayed its compact black loading overlay and closed the map after arrival. No console errors in the final review.
- Focused tests cover independent movement/look pointer lifecycles and cancellation, phone detection, foliage reduction and weather profile retention.
- Actual iPhone/Android hardware, Safari and X embedded browser performance have not been measured. Browser-sized review is not a hardware benchmark.
- World construction still happens largely upfront. The phone profile reduces draw radius, geometry, pixel count, weather detail and expensive passes; it does not solve all initial startup CPU work.
- Before sharing broadly, open the deployed page on a real phone, start at Scott, move and look simultaneously, bike, rotate, teleport and resume after switching apps.
