/* Step-by-step instructions. Pictures are made from the site itself by tools/shots.js, variant 99.
   Numbers in brackets point at the marks on the picture. */
const GUIDE = (() => {
  const G = {
    1: [
      ['Write out the numbers from the description', 'You need the number of windows (1), the windows with an attack (2) and how many alarms the shift has time to check (3).'],
      ['Compare the systems', 'Switch between the systems (1). Circles in the field are false alarms, diamonds are windows with an attack (2). Below it says how often the system makes mistakes (3).'],
      ['Calculate and choose', 'False alarms: multiply the number of windows by the error rate (1). Share of genuine ones: divide the attacks noticed by all the alarms (2). Install the system whose alarms the shift can handle (3).'],
      ['Distribute the tasks', 'For each task choose who will do it (1).'],
      ['Commit the decision', 'After you press the blue button you will see the points, the correct answers and the explanations (1). Write a conclusion (2) and save the file for the report (3). Every module ends this way.']],
    2: [
      ['Mark the corrupted rows', 'Look through the recording row by row. Look for a level that cannot exist, a repetition and a time out of order. Put a mark on the left (1).'],
      ['Review the features', 'There is an explanation under each name (1). Uncheck the features that tell where and how the recording was made rather than what the intruder did (2).'],
      ['Evaluate several options', 'Choose how to set data aside for testing (1) and train the model (2). Every attempt stays in the log (3).'],
      ['Explain your choice', 'Here you can see without which features the model will go to the new building (1). Give an answer (2) and commit the decision (3).']],
    3: [
      ['Train the models', 'Press the button (1) and wait a few seconds.'],
      ['Choose a model', 'Compare the mean recall (1), the speed and the size. Press the name of a model (2).'],
      ['Set the threshold', 'Move the slider (1). Windows to the right of the dashed line become alarms (2). The number of false alarms must fit the budget (3).'],
      ['Find the weak spot', 'See which of the three attacks the model misses most often and give an answer (1). This detector will go with you to the night shift.']],
    4: [
      ['Train the autoencoder', 'Choose how many numbers the features are compressed to (1) and press the button (2) while the error is falling (3). Try at least two widths.'],
      ['Set the threshold', 'Percentile 99 means that one in a hundred ordinary windows will raise an alarm (1). The network considers windows above the dashed line unusual (2).'],
      ['Examine a window', 'Press a mark above the threshold. You will see which features the network could not reconstruct (1) and the frames themselves (2).'],
      ['Name the event', 'Say what happened at night (1) and what will be on duty next (2).']],
    5: [
      ['Choose the features', 'Some describe the transmitter, others the room (1). To see the difference, move the pumps to other wards (2).'],
      ['Train and set the threshold', 'Compare recordings of one day and of three days (1). The threshold (2) must let your own devices through and reject foreign ones (3).'],
      ['Compare the pumps', 'A yellow strip means that the distance is greater than the threshold (1). Choose a pump (2) and compare its figure with the reference (3).'],
      ['Name the fake one', 'One pump is fake, another was simply moved. Choose the fake one (1).']],
    6: [
      ['See what has changed', 'The number of alarms has grown (1). Check whether the number of frames has changed (2) and which features became different (3).'],
      ['Open the incidents', 'Choose an incident (1). Compare the level of the deauthentication frames with the level of the beacons and look at the reason code (2).'],
      ['Name the cause and the action', 'First the cause (1), then the decision about the model (2). The meanings of the codes are written below.']],
    7: [
      ['Try to get around the detector', 'Choose whose numbers the forged frames will have (1). Press a cell (2): a row is the level difference, a column is frames per second. There are twelve attempts.'],
      ['Find the blind zone', 'In a red cell the attack is noticed in less than half of the minutes (1). Below you can see how long the clients stay without a connection (2).'],
      ['Close it', 'Choose two measures (1) and commit the decision. In the review the adversary will look for a new blind zone, already knowing about the protection.']],
    8: [
      ['Run the training', 'Run 10 rounds without exclusions (1). The chart will show how the model forgets deauthentication (2).'],
      ['Compare the updates', 'See which attacks a hospital has seen (1) and how its update changes the model (2). Mark the suspicious hospitals on the left (3).'],
      ['Check the decision', 'Try different rules (1) and run the rounds once more. Compare the attempts in the table (2).'],
      ['Give an answer', 'What remains is the question about secure aggregation (1).']],
    9: [
      ['Compare the report with your own recordings', 'Open the “Our recordings” check (1) and find where the numbers differ (2).'],
      ['See what the model relies on', 'A longer bar means a larger contribution of a feature (1). Ask yourself whether another hospital will have such a feature.'],
      ['Check the probabilities', 'The points should lie near the line (1). The button shows whether calibration will help (2).'],
      ['Make a decision', 'Name what the check revealed (1) and choose a decision (2).']],
    10: [
      ['Write a policy', 'Change the rules (1) and watch the four requirements (2). A red line above a number means that the requirement is not met.'],
      ['Look at the events', 'Switch between the kinds of events (1). A yellow strip shows when a device was disconnected (2). The next click opens another event of the same kind.'],
      ['Check the log', 'Recalculate the hashes (1) and compare the last one with the one written on paper (2).'],
      ['Protect the assistant', 'Choose what happened to the log (1) and two measures for the assistant (2).']],
    11: [
      ['Look at the signals', 'Switch between the sources (1). Compare the spectrogram (2) with the numbers: the usual limits of each feature are in the last column (3).'],
      ['Train the model', 'Two features describe the reception conditions, not the signal (1). Choose how to set data aside for testing (2) and train the model (3).'],
      ['Compare the attempts', 'The log shows how F1 changes after an honest split (1).'],
      ['Set the threshold by the price', 'Move the slider (1) until the cost of errors becomes the lowest (2).'],
      ['Give the answers', 'Enter the F1 you really promise on new sessions (1) and choose an aircraft the monitoring station cannot hear (2).']],
    12: [
      ['Compare the events', 'Yellow strips mark three events (1). Switch between the indicators (2) and see what changes in each of them (3).'],
      ['Set up the alarm', 'Choose the indicator (1), the way of setting the threshold (2), the baseline (3) and the deviation (4). Both receivers in the table must meet the requirement (5).'],
      ['Name the events', 'Give the cause of each event (1) and a way to detect spoofing (2).']],
    13: [
      ['Allow the answer “I don’t know”', 'Move the slider (1) so that the new windows are filtered out and most of the known ones stay (2). The dashed line on the chart is the threshold (3).'],
      ['Group the unfamiliar windows', 'Change the radius (1). The numbers on the chart (2) correspond to the rows of the table (3).'],
      ['Recognize the signal', 'Choose the group that repeats in many sessions (1), name the source (2) and explain the model’s error (3).']],
    14: [
      ['Find the mode that hides the drone', 'Press a cell (1). Below you can see how many windows were noticed and what the intruder pays for it (2), and what the signal looks like (3).'],
      ['Compare the measures', 'Switch between the protections (1). Each adds a row to the table (2). You need the one that keeps F1 in both modes.'],
      ['Check whether the number can be trusted', 'Compare how many genuine UAVs there are among windows with the same score in the normal and the quiet mode (1).'],
      ['Give the answers', 'Compare F1 at new places (1), check the chosen mode (2), choose a protection (3) and explain the score (4).']],
    15: [
      ['Compare the pictures', 'Switch the source (1). The frame shows how much the network sees (2). The numbers of the features are almost the same (3).'],
      ['Train the network', 'Choose the number of convolutions (1) and sessions (2), press the button (3). See how many answers are correct on new sessions (4).'],
      ['Give the answers', 'Calculate the receptive field (1) and the stream of samples (2), then explain what the features do not see (3).']],
    16: [
      ['Become a curious coordinator', 'Switch between the numbers of the update (1) and look for what divides the sensors into two groups (2).'],
      ['Design the network', 'Choose the number of sensors (1), the protection (2) and the ε budget (3). After the training you will see which requirements are met (4).'],
      ['Give the answers', 'Mark the sensors that heard a UAV (1), calculate the volume of the recordings (2) and decide what to do with the unusual update (3).']],
    17: [
      ['Look at the signals', 'Switch between the shifts (1). Circles are the signals of three sensors, a yellow strip is a flyby. Below you can see when the rule fired (2).'],
      ['Build a rule', 'Choose how many sensors must signal (1), the coincidence window (2) and the pair to count as one vote (3). Below them you can see whether the requirements are met (4).'],
      ['Find the common cause', 'Compare the coincidences of errors in the recording with those expected for independent sensors (1).'],
      ['Give the answers', 'Calculate the false alarms of the whole network (1), name the pair of sensors (2) and decide what to do with the signal of one sensor (3).']],
    shift: [
      ['Start the shift', 'Check which detector goes with you (1) and press the button (2). A team plays on one variant.'],
      ['Check the alarms and complaints', 'A yellow circle means that the event has not been checked yet. Open the frames (1) or check the complaint (2). There are four points per turn (3).'],
      ['Act when there is evidence', 'Under each action you can see whether it is justified (1). The result appears at once. When you have finished, press “End the turn” at the top.'],
      ['Reconstruct the events', 'After the twelfth turn answer three questions from the log (1) and open the review (2).'],
      ['Read the review', 'The table shows what the intruder did and what the model noticed (1). Below is the same night through the eyes of other models (2). Save the file for the report.']]
  };
  const out = {};
  for (const [k, l] of Object.entries(G)) out[k] = l.map(([t, p], i) => { const img = `${k === 'shift' ? 'shift' : 'p' + String(k).padStart(2, '0')}-${i + 1}.webp`; return { t, p, img, h: (typeof GSIZE === 'undefined' ? {} : GSIZE)[img] ?? 700, alt: 'Screenshot: '+(/^([A-ZА-ЯІЇЄҐ]{2}|Wi-|[A-Z]\d)/.test(t) ? t : t[0].toLowerCase() + t.slice(1)) }; });
  return out;
})();
if (typeof module !== 'undefined') module.exports = GUIDE;
